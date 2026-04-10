from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session
from sqlalchemy import func, extract
from typing import List
from datetime import datetime

from database import get_db
from routers.auth import get_current_user
import models, schemas

router = APIRouter(prefix="/analytics", tags=["analytics"])


def auth(authorization: str = Header(...), db: Session = Depends(get_db)):
    token = authorization.replace("Bearer ", "")
    return get_current_user(token, db)


@router.get("/summary", response_model=schemas.MonthlySummary)
def monthly_summary(
    month: int = None,
    year: int = None,
    user=Depends(auth),
    db: Session = Depends(get_db),
):
    now = datetime.utcnow()
    month = month or now.month
    year = year or now.year

    txs = db.query(models.Transaction).filter(
        models.Transaction.user_id == user.id,
        extract("month", models.Transaction.date) == month,
        extract("year", models.Transaction.date) == year,
    ).all()

    total_income = sum(t.amount for t in txs if t.type == "income")
    total_expense = sum(t.amount for t in txs if t.type == "expense")
    savings = total_income - total_expense

    # Category breakdown for expenses
    cat_totals = {}
    for t in txs:
        if t.type == "expense":
            cat_totals[t.category] = cat_totals.get(t.category, 0) + t.amount

    categories = []
    for cat, total in cat_totals.items():
        pct = round((total / total_expense * 100) if total_expense > 0 else 0, 1)
        categories.append(schemas.CategorySummary(category=cat, total=round(total, 2), percentage=pct))

    categories.sort(key=lambda x: x.total, reverse=True)

    return schemas.MonthlySummary(
        month=month,
        year=year,
        total_income=round(total_income, 2),
        total_expense=round(total_expense, 2),
        savings=round(savings, 2),
        categories=categories,
    )


@router.get("/trend")
def spending_trend(months: int = 6, user=Depends(auth), db: Session = Depends(get_db)):
    """Returns monthly income/expense totals for the last N months."""
    from datetime import date
    import calendar

    now = datetime.utcnow()
    result = []
    for i in range(months - 1, -1, -1):
        m = (now.month - 1 - i) % 12 + 1
        y = now.year + ((now.month - 1 - i) // 12)
        txs = db.query(models.Transaction).filter(
            models.Transaction.user_id == user.id,
            extract("month", models.Transaction.date) == m,
            extract("year", models.Transaction.date) == y,
        ).all()
        result.append({
            "month": m,
            "year": y,
            "income": round(sum(t.amount for t in txs if t.type == "income"), 2),
            "expense": round(sum(t.amount for t in txs if t.type == "expense"), 2),
        })
    return result


@router.get("/alerts", response_model=List[schemas.AlertOut])
def get_alerts(user=Depends(auth), db: Session = Depends(get_db)):
    alerts = db.query(models.Alert).filter(
        models.Alert.user_id == user.id,
    ).order_by(models.Alert.created_at.desc()).limit(20).all()
    return alerts


@router.put("/alerts/{alert_id}/read")
def mark_alert_read(alert_id: int, user=Depends(auth), db: Session = Depends(get_db)):
    alert = db.query(models.Alert).filter(
        models.Alert.id == alert_id,
        models.Alert.user_id == user.id,
    ).first()
    if alert:
        alert.is_read = True
        db.commit()
    return {"message": "Marked as read"}


@router.get("/budgets", response_model=List[schemas.BudgetOut])
def get_budgets(user=Depends(auth), db: Session = Depends(get_db)):
    return db.query(models.Budget).filter(models.Budget.user_id == user.id).all()


@router.post("/budgets", response_model=schemas.BudgetOut)
def set_budget(data: schemas.BudgetCreate, user=Depends(auth), db: Session = Depends(get_db)):
    existing = db.query(models.Budget).filter(
        models.Budget.user_id == user.id,
        models.Budget.category == data.category,
        models.Budget.month == data.month,
        models.Budget.year == data.year,
    ).first()
    if existing:
        existing.monthly_limit = data.monthly_limit
        db.commit()
        db.refresh(existing)
        return existing
    budget = models.Budget(user_id=user.id, **data.model_dump())
    db.add(budget)
    db.commit()
    db.refresh(budget)
    return budget
