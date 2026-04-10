from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine
import models

from routers import auth, transactions, cards, analytics, chat

# Create all tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Personal Finance Manager API",
    description="Backend for Personal Finance Manager mobile app — BSc BIS Final Year Project",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(transactions.router)
app.include_router(cards.router)
app.include_router(analytics.router)
app.include_router(chat.router)


@app.get("/")
def root():
    return {"message": "Personal Finance Manager API is running", "version": "1.0.0"}


@app.get("/health")
def health():
    return {"status": "ok"}
