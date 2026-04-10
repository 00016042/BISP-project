from fastapi import APIRouter, Depends, Header
from sqlalchemy.orm import Session
from datetime import datetime
import os, json, re

from database import get_db
from routers.auth import get_current_user
from routers.notifications import send_transaction_alert, send_alert
from ml.anomaly_detector import check_anomaly
import models, schemas

router = APIRouter(prefix="/chat", tags=["chat"])


def auth(authorization: str = Header(...), db: Session = Depends(get_db)):
    token = authorization.replace("Bearer ", "")
    return get_current_user(token, db)


CATEGORIES = ["Food", "Transport", "Rent", "Utilities", "Shopping", "Health",
              "Entertainment", "Education", "Savings", "Income", "Other"]

CATEGORY_KEYWORDS = {
    "Food": ["food", "lunch", "dinner", "breakfast", "restaurant", "cafe", "coffee",
             "groceries", "grocery", "eat", "meal", "pizza", "burger", "sushi", "snack"],
    "Transport": ["taxi", "uber", "bus", "metro", "subway", "train", "fuel", "petrol",
                  "gas", "transport", "travel", "ride", "car", "lyft"],
    "Shopping": ["shopping", "clothes", "shirt", "shoes", "store", "mall", "amazon",
                 "bought", "purchase", "market"],
    "Health": ["doctor", "pharmacy", "medicine", "hospital", "gym", "health", "medical",
               "drug", "clinic", "dentist"],
    "Entertainment": ["movie", "cinema", "netflix", "game", "concert", "party",
                      "entertainment", "fun", "club", "bar"],
    "Utilities": ["electricity", "water", "internet", "phone", "bill", "utility",
                  "utilities", "subscription"],
    "Rent": ["rent", "apartment", "housing", "landlord"],
    "Education": ["book", "course", "school", "university", "tuition", "education",
                  "class", "lesson", "study"],
    "Income": ["salary", "income", "received", "earned", "paid me", "freelance",
               "bonus", "got paid", "wage"],
}


def rule_based_parse(message: str) -> dict:
    """Fast local parser — works without any API key."""
    msg = message.lower()

    amount_match = re.search(r'\$?\s*(\d+(?:\.\d{1,2})?)', msg)
    if not amount_match:
        return {"is_transaction": False, "reply": "I couldn't find an amount. Try: 'I spent $25 on food'"}
    amount = float(amount_match.group(1))

    is_income = any(w in msg for w in ["received", "earned", "salary", "got paid", "income", "bonus", "wage"])
    tx_type = "income" if is_income else "expense"

    category = "Other"
    for cat, keywords in CATEGORY_KEYWORDS.items():
        if any(k in msg for k in keywords):
            category = cat
            break

    if is_income:
        category = "Income"

    action = "received" if is_income else "spent"
    reply = f"Got it! I've recorded that you {action} ${amount:.2f} for {category}. ✅"

    return {
        "is_transaction": True,
        "amount": amount,
        "type": tx_type,
        "category": category,
        "description": message[:80],
        "reply": reply,
    }


def parse_with_gemini(message: str, user_name: str) -> dict:
    """Call Gemini API to parse natural language into transaction data."""
    api_key = os.getenv("GEMINI_API_KEY", "")
    if not api_key or api_key == "your_gemini_api_key_here":
        return {"error": "no_key"}

    import urllib.request
    prompt = f"""You are a personal finance assistant for {user_name}.
The user said: "{message}"

Extract transaction info if present. Return JSON only:
{{
  "is_transaction": true/false,
  "amount": number or null,
  "type": "income" or "expense" or null,
  "category": one of {CATEGORIES} or null,
  "description": short description or null,
  "reply": friendly response to show user
}}

If no transaction mentioned, set is_transaction to false and just write a helpful reply."""

    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}]
    }).encode()

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key={api_key}"
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read())
            text = data["candidates"][0]["content"]["parts"][0]["text"]
            text = re.sub(r"```json\n?|\n?```", "", text).strip()
            return json.loads(text)
    except Exception as e:
        return {"error": str(e)}


@router.post("/", response_model=schemas.ChatResponse)
def chat(
    msg: schemas.ChatMessage,
    user=Depends(auth),
    db: Session = Depends(get_db),
):
    result = parse_with_gemini(msg.message, user.name)

    if result.get("error") == "no_key" or "429" in str(result.get("error", "")) or "limit" in str(result.get("error", "")).lower():
        result = rule_based_parse(msg.message)
    elif result.get("error"):
        result = rule_based_parse(msg.message)

    if not result.get("is_transaction") or not result.get("amount"):
        return schemas.ChatResponse(reply=result.get("reply", "How can I help you with your finances?"))

    tx = models.Transaction(
        user_id=user.id,
        amount=result["amount"],
        type=result.get("type", "expense"),
        category=result.get("category", "Other"),
        description=result.get("description"),
        date=datetime.utcnow(),
        card_id=msg.card_id,
        source="llm",
    )
    db.add(tx)
    db.commit()
    db.refresh(tx)

    # Send transaction alert and check for anomaly
    if tx.type == "expense":
        send_transaction_alert(user, tx, db)
        alert_msg = check_anomaly(user.id, tx.category, db)
        if alert_msg:
            send_alert(user, alert_msg, tx.category, db)

    return schemas.ChatResponse(
        reply=result.get("reply", f"Got it! Recorded ${result['amount']} for {result.get('category', 'Other')}."),
        transaction_created=tx,
    )
