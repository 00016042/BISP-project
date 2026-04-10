from sqlalchemy.orm import Session
from sqlalchemy import extract
from datetime import datetime
import models
import os
import requests


def _push_fcm(user, title: str, body: str):
    """Send push notification via FCM if configured."""
    fcm_key = os.getenv("FCM_SERVER_KEY")
    if fcm_key and user.phone_token and fcm_key != "your_fcm_server_key_here":
        try:
            requests.post(
                "https://fcm.googleapis.com/fcm/send",
                headers={
                    "Authorization": f"key={fcm_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "to": user.phone_token,
                    "notification": {"title": title, "body": body},
                },
                timeout=5,
            )
        except Exception:
            pass


def send_transaction_alert(user, tx, db: Session):
    """Send TRANSACTION_ALERT immediately when any expense is recorded."""
    if tx.type != "expense":
        return

    # Get card info if the expense is linked to a card
    card_info = ""
    if tx.card_id:
        card = db.query(models.Card).filter(models.Card.id == tx.card_id).first()
        if card:
            card_info = f" | {card.name} (••{card.last_four})"

    # Calculate remaining budget for this category this month
    now = datetime.utcnow()
    budget = db.query(models.Budget).filter(
        models.Budget.user_id == user.id,
        models.Budget.category == tx.category,
        models.Budget.month == now.month,
        models.Budget.year == now.year,
    ).first()

    budget_info = ""
    if budget:
        spent_txs = db.query(models.Transaction).filter(
            models.Transaction.user_id == user.id,
            models.Transaction.category == tx.category,
            models.Transaction.type == "expense",
            extract("month", models.Transaction.date) == now.month,
            extract("year", models.Transaction.date) == now.year,
        ).all()
        spent = sum(t.amount for t in spent_txs)
        remaining = budget.monthly_limit - spent
        if remaining >= 0:
            budget_info = f" | ${remaining:.0f} left in {tx.category} budget"
        else:
            budget_info = f" | ${abs(remaining):.0f} over {tx.category} budget"

    body = f"${tx.amount:.2f} for {tx.category}{card_info}{budget_info}"

    # Save to alerts table so it shows in-app
    alert = models.Alert(
        user_id=user.id,
        message=f"Payment recorded: ${tx.amount:.2f} for {tx.category}{card_info}{budget_info}",
        category=tx.category,
    )
    db.add(alert)
    db.commit()

    _push_fcm(user, "Payment Recorded 💳", body)


def send_budget_warning(user, category: str, spent: float, limit: float, db: Session):
    """Send BUDGET_WARNING when a budget category hits 80% or 100%."""
    pct = (spent / limit) * 100 if limit > 0 else 0
    if pct >= 100:
        msg = (
            f"You've reached your {category} budget limit (${limit:.0f}). "
            f"You've spent ${spent:.0f} this month."
        )
        title = "Budget Limit Reached 🔴"
    else:
        msg = (
            f"You've used {pct:.0f}% of your {category} budget. "
            f"${limit - spent:.0f} remaining this month."
        )
        title = "Budget Warning 🟡"

    alert = models.Alert(user_id=user.id, message=msg, category=category)
    db.add(alert)
    db.commit()
    _push_fcm(user, title, msg)


def send_alert(user, message: str, category: str, db: Session):
    """Save ANOMALY_ALERT to DB and push via FCM."""
    alert = models.Alert(user_id=user.id, message=message, category=category)
    db.add(alert)
    db.commit()
    _push_fcm(user, "Unusual Spending Detected ⚠️", message)
