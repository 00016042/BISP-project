from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime


# ── Auth ────────────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    name: str
    email: str
    password: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserOut(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime
    model_config = {"from_attributes": True}

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut

class FCMTokenUpdate(BaseModel):
    phone_token: str


# ── Transactions ─────────────────────────────────────────────────────────────
class TransactionCreate(BaseModel):
    amount: float
    type: str           # "income" | "expense"
    category: str
    description: Optional[str] = None
    date: Optional[datetime] = None
    card_id: Optional[int] = None

class TransactionOut(BaseModel):
    id: int
    amount: float
    type: str
    category: str
    description: Optional[str]
    date: datetime
    source: str
    card_id: Optional[int]
    model_config = {"from_attributes": True}


# ── Cards ────────────────────────────────────────────────────────────────────
class CardCreate(BaseModel):
    name: str
    bank_name: str
    last_four: str
    card_type: str

class CardOut(BaseModel):
    id: int
    name: str
    bank_name: str
    last_four: str
    card_type: str
    is_active: bool
    created_at: datetime
    model_config = {"from_attributes": True}


# ── Budget ────────────────────────────────────────────────────────────────────
class BudgetCreate(BaseModel):
    category: str
    monthly_limit: float
    month: int
    year: int

class BudgetOut(BaseModel):
    id: int
    category: str
    monthly_limit: float
    month: int
    year: int
    model_config = {"from_attributes": True}


# ── Chat ──────────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    message: str
    card_id: Optional[int] = None

class ChatResponse(BaseModel):
    reply: str
    transaction_created: Optional[TransactionOut] = None


# ── Analytics ─────────────────────────────────────────────────────────────────
class CategorySummary(BaseModel):
    category: str
    total: float
    percentage: float

class MonthlySummary(BaseModel):
    month: int
    year: int
    total_income: float
    total_expense: float
    savings: float
    categories: List[CategorySummary]

class AlertOut(BaseModel):
    id: int
    message: str
    category: Optional[str]
    is_read: bool
    created_at: datetime
    model_config = {"from_attributes": True}
