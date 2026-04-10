"""
Seed script: generates realistic synthetic transaction data using Faker
for testing the ML anomaly detection model.
Run: python ml/seed_data.py
"""
import sys, os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from faker import Faker
from database import SessionLocal, engine
import models
from datetime import datetime, timedelta
import random

models.Base.metadata.create_all(bind=engine)
fake = Faker()

CATEGORIES = {
    "Food": (50, 200),
    "Transport": (20, 100),
    "Rent": (300, 500),
    "Utilities": (30, 80),
    "Shopping": (30, 150),
    "Health": (20, 100),
    "Entertainment": (20, 80),
}

def seed(user_id: int, months: int = 6):
    db = SessionLocal()
    now = datetime.utcnow()

    for m_back in range(1, months + 1):
        month_date = now - timedelta(days=30 * m_back)
        # Income
        db.add(models.Transaction(
            user_id=user_id,
            amount=round(random.uniform(1500, 2500), 2),
            type="income",
            category="Income",
            description="Monthly salary",
            date=month_date.replace(day=1),
            source="seed",
        ))
        # Expenses
        for cat, (lo, hi) in CATEGORIES.items():
            n = random.randint(3, 8)
            for _ in range(n):
                db.add(models.Transaction(
                    user_id=user_id,
                    amount=round(random.uniform(lo, hi), 2),
                    type="expense",
                    category=cat,
                    description=fake.sentence(nb_words=4),
                    date=month_date + timedelta(days=random.randint(0, 27)),
                    source="seed",
                ))

    db.commit()
    db.close()
    print(f"Seeded {months} months of data for user {user_id}")


if __name__ == "__main__":
    uid = int(sys.argv[1]) if len(sys.argv) > 1 else 1
    seed(uid)
