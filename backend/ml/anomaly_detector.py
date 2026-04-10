"""
Anomaly Detection Module
Uses Z-score method to detect when a user's spending in a category
significantly exceeds their historical average (> 2 standard deviations).
"""
from sqlalchemy.orm import Session
from sqlalchemy import extract
from datetime import datetime
import models


def get_monthly_spending(user_id: int, category: str, db: Session) -> list[float]:
    """Returns list of monthly spending totals for a category (last 6 months)."""
    now = datetime.utcnow()
    monthly_totals = []

    for i in range(1, 7):  # Look back 6 months (excluding current)
        m = (now.month - 1 - i) % 12 + 1
        y = now.year + ((now.month - 1 - i) // 12)

        txs = db.query(models.Transaction).filter(
            models.Transaction.user_id == user_id,
            models.Transaction.category == category,
            models.Transaction.type == "expense",
            extract("month", models.Transaction.date) == m,
            extract("year", models.Transaction.date) == y,
        ).all()

        total = sum(t.amount for t in txs)
        if total > 0:
            monthly_totals.append(total)

    return monthly_totals


def check_anomaly(user_id: int, category: str, db: Session) -> str | None:
    """
    Checks if current month's spending in a category is anomalous.
    Returns an alert message string if anomaly detected, else None.
    """
    now = datetime.utcnow()

    # Get current month's total for this category
    current_txs = db.query(models.Transaction).filter(
        models.Transaction.user_id == user_id,
        models.Transaction.category == category,
        models.Transaction.type == "expense",
        extract("month", models.Transaction.date) == now.month,
        extract("year", models.Transaction.date) == now.year,
    ).all()
    current_total = sum(t.amount for t in current_txs)

    # Get historical data
    history = get_monthly_spending(user_id, category, db)
    if len(history) < 2:
        return None  # Not enough data to detect anomaly

    mean = sum(history) / len(history)
    variance = sum((x - mean) ** 2 for x in history) / len(history)
    std = variance ** 0.5

    if std == 0:
        return None  # No variation in history

    z_score = (current_total - mean) / std

    if z_score > 2.0:
        pct_increase = round(((current_total - mean) / mean) * 100)
        return (
            f"Alert: Your {category} spending this month (${current_total:.0f}) "
            f"is {pct_increase}% higher than your average (${mean:.0f}). "
            f"Consider reviewing your {category} expenses."
        )

    return None
