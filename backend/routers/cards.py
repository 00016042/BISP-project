from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from routers.auth import get_current_user
import models, schemas

router = APIRouter(prefix="/cards", tags=["cards"])


def auth(authorization: str = Header(...), db: Session = Depends(get_db)):
    token = authorization.replace("Bearer ", "")
    return get_current_user(token, db)


@router.get("/", response_model=List[schemas.CardOut])
def get_cards(user=Depends(auth), db: Session = Depends(get_db)):
    return db.query(models.Card).filter(
        models.Card.user_id == user.id,
        models.Card.is_active == True,
    ).all()


@router.post("/", response_model=schemas.CardOut)
def add_card(data: schemas.CardCreate, user=Depends(auth), db: Session = Depends(get_db)):
    card = models.Card(
        user_id=user.id,
        name=data.name,
        bank_name=data.bank_name,
        last_four=data.last_four,
        card_type=data.card_type,
    )
    db.add(card)
    db.commit()
    db.refresh(card)
    return card


@router.delete("/{card_id}")
def remove_card(card_id: int, user=Depends(auth), db: Session = Depends(get_db)):
    card = db.query(models.Card).filter(
        models.Card.id == card_id,
        models.Card.user_id == user.id,
    ).first()
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    card.is_active = False
    db.commit()
    return {"message": "Card removed"}


# ── Plaid sandbox link token (returns mock for now) ──────────────────────────
@router.post("/plaid/link-token")
def get_plaid_link_token(user=Depends(auth)):
    # When PLAID_CLIENT_ID is configured, replace with real Plaid API call
    return {
        "link_token": "sandbox-link-token-placeholder",
        "message": "Configure PLAID_CLIENT_ID and PLAID_SECRET in .env to enable real card linking",
    }


@router.post("/plaid/exchange")
def exchange_plaid_token(public_token: str, user=Depends(auth), db: Session = Depends(get_db)):
    # Placeholder: exchange public_token for access_token with Plaid
    return {"message": "Plaid token exchange — configure credentials in .env to activate"}
