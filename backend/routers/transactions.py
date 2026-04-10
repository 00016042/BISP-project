from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from sqlalchemy import extract
from typing import List, Optional
from datetime import datetime

from database import get_db
from routers.auth import get_current_user
from ml.anomaly_detector import check_anomaly
from routers.notifications import send_alert, send_transaction_alert, send_budget_warning
import models, schemas

router = APIRouter(prefix="/transactions", tags=["transactions"])


def auth(authorization: str = Header(...), db: Session = Depends(get_db)):
    token = authorization.replace("Bearer ", "")
    return get_current_user(token, db)


def _check_budget_warning(user, tx, db: Session):
    """Send a budget warning if the category hits 80% or 100% of its limit."""
    now = datetime.utcnow()
    budget = db.query(models.Budget).filter(
        models.Budget.user_id == user.id,
        models.Budget.category == tx.category,
        models.Budget.month == now.month,
        models.Budget.year == now.year,
    ).first()
    if not budget:
        return

    spent_txs = db.query(models.Transaction).filter(
        models.Transaction.user_id == user.id,
        models.Transaction.category == tx.category,
        models.Transaction.type == "expense",
        extract("month", models.Transaction.date) == now.month,
        extract("year", models.Transaction.date) == now.year,
    ).all()
    spent = sum(t.amount for t in spent_txs)
    pct = (spent / budget.monthly_limit) * 100 if budget.monthly_limit > 0 else 0

    # Warn at 80% and again at 100%
    if pct >= 80:
        send_budget_warning(user, tx.category, spent, budget.monthly_limit, db)


@router.get("/", response_model=List[schemas.TransactionOut])
def get_transactions(
    limit: int = 50,
    category: Optional[str] = None,
    type: Optional[str] = None,
    user=Depends(auth),
    db: Session = Depends(get_db),
):
    query = db.query(models.Transaction).filter(models.Transaction.user_id == user.id)
    if category:
        query = query.filter(models.Transaction.category == category)
    if type:
        query = query.filter(models.Transaction.type == type)
    return query.order_by(models.Transaction.date.desc()).limit(limit).all()


@router.post("/", response_model=schemas.TransactionOut)
def create_transaction(
    data: schemas.TransactionCreate,
    user=Depends(auth),
    db: Session = Depends(get_db),
):
    tx = models.Transaction(
        user_id=user.id,
        amount=data.amount,
        type=data.type,
        category=data.category,
        description=data.description,
        date=data.date or datetime.utcnow(),
        card_id=data.card_id,
        source="manual",
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    if tx.type == "expense":
        # 1. Immediate transaction alert
        send_transaction_alert(user, tx, db)
        # 2. Budget warning if 80%+ used
        _check_budget_warning(user, tx, db)
        # 3. Anomaly detection alert
        alert_msg = check_anomaly(user.id, tx.category, db)
        if alert_msg:
            send_alert(user, alert_msg, tx.category, db)

    return tx


@router.put("/{tx_id}", response_model=schemas.TransactionOut)
def update_transaction(
    tx_id: int,
    data: schemas.TransactionCreate,
    user=Depends(auth),
    db: Session = Depends(get_db),
):
    tx = db.query(models.Transaction).filter(
        models.Transaction.id == tx_id,
        models.Transaction.user_id == user.id,
    ).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    tx.amount = data.amount
    tx.type = data.type
    tx.category = data.category
    tx.description = data.description
    if data.date:
        tx.date = data.date
    db.commit()
    db.refresh(tx)
    return tx


@router.delete("/{tx_id}")
def delete_transaction(tx_id: int, user=Depends(auth), db: Session = Depends(get_db)):
    tx = db.query(models.Transaction).filter(
        models.Transaction.id == tx_id,
        models.Transaction.user_id == user.id,
    ).first()
    if not tx:
        raise HTTPException(status_code=404, detail="Transaction not found")
    db.delete(tx)
    db.commit()
    return {"message": "Deleted"}
