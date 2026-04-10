# Personal Finance Manager 💳

A mobile application built as a BSc Business Information Systems Final Year Project at Westminster International University in Tashkent (WIUT).

The app helps users track their spending by linking their bank cards, logging expenses through an AI-powered natural language interface, detecting unusual spending using machine learning, and sending real-time notifications to their phone every time money is spent.

---

## Features

- **Card Linking** — Users securely link their bank cards to the app. All expenses are tracked per card. No bank data sharing required.
- **AI Expense Entry** — Users describe expenses in natural language (e.g. "spent $30 on food today with my Visa"). Google Gemini extracts the amount, category, and card automatically.
- **Real-Time Transaction Alerts** — Every time an expense is recorded, the app instantly sends a push notification showing the amount, card used, category, and remaining budget.
- **Anomaly Detection** — A machine learning model (Isolation Forest) runs in the background and sends an alert when spending in any category is unusually high compared to the user's history.
- **Budget Warnings** — Notifications fire when a spending category reaches 80% or 100% of its monthly budget limit.
- **Dashboard** — Monthly income, expenses, savings summary, category breakdown, and 6-month spending trend chart.
- **Biometric Login** — Users can log in with fingerprint or Face ID after the first login.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React Native (Expo) |
| Backend | Python FastAPI |
| Database | SQLite (development) / PostgreSQL (production) |
| AI / LLM | Google Gemini API |
| ML Model | Scikit-learn — Isolation Forest |
| Push Notifications | Firebase Cloud Messaging (FCM) |
| Card Linking | Plaid API (sandbox) |
| Auth | JWT + Biometric |

---

## Project Structure

```
FinanceApp/
├── backend/
│   ├── main.py               # FastAPI app entry point
│   ├── models.py             # Database models
│   ├── schemas.py            # Pydantic request/response schemas
│   ├── database.py           # DB connection
│   ├── routers/
│   │   ├── auth.py           # Register, login, JWT
│   │   ├── transactions.py   # Create, list, delete transactions
│   │   ├── cards.py          # Card linking and management
│   │   ├── analytics.py      # Summary, trends, budgets, alerts
│   │   ├── chat.py           # Gemini LLM natural language entry
│   │   └── notifications.py  # FCM push notification functions
│   └── ml/
│       └── anomaly_detector.py  # Isolation Forest anomaly detection
├── frontend/
│   ├── App.js
│   ├── src/
│   │   ├── screens/
│   │   │   ├── LoginScreen.js
│   │   │   ├── RegisterScreen.js
│   │   │   ├── DashboardScreen.js
│   │   │   ├── TransactionsScreen.js
│   │   │   ├── AddTransactionScreen.js
│   │   │   ├── CardsScreen.js
│   │   │   └── ChatScreen.js
│   │   ├── navigation/
│   │   │   └── AppNavigator.js
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   └── services/
│   │       └── api.js        # All API calls
├── start-backend.bat
└── start-frontend.bat
```

---

## Getting Started

### Prerequisites

- Python 3.11+
- Node.js 18+
- Expo Go app on your phone (or an Android emulator)

---

### Backend Setup

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
pip install fastapi uvicorn sqlalchemy passlib[bcrypt] python-jose requests scikit-learn
```

Create a `.env` file inside `backend/`:

```env
SECRET_KEY=your-secret-key
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=10080
GEMINI_API_KEY=your_gemini_api_key
PLAID_CLIENT_ID=your_plaid_client_id
PLAID_SECRET=your_plaid_secret
PLAID_ENV=sandbox
FCM_SERVER_KEY=your_fcm_server_key
DATABASE_URL=sqlite:///./financeapp.db
```

Run the backend:

```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API docs available at: `http://localhost:8000/docs`

---

### Frontend Setup

```bash
cd frontend
npm install
npx expo start
```

Scan the QR code with Expo Go on your phone, or press `a` to open in an Android emulator.

> **Note:** If testing on a physical device, open `frontend/src/services/api.js` and change `BASE_URL` from `http://10.0.2.2:8000` to your PC's local IP address (e.g. `http://192.168.1.5:8000`).

---

## Notification Types

| Type | Priority | When it fires |
|---|---|---|
| `TRANSACTION_ALERT` | High | Immediately when any expense is saved |
| `ANOMALY_ALERT` | High | When ML model detects unusual spending |
| `BUDGET_WARNING` | Medium | When a category reaches 80% or 100% of budget |
| `SAVINGS_MILESTONE` | Low | When a savings goal milestone is reached |

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Login and receive JWT token |
| GET | `/transactions/` | List all transactions |
| POST | `/transactions/` | Add a manual transaction |
| GET | `/cards/` | List linked cards |
| POST | `/cards/` | Add a new card |
| POST | `/chat/` | Log expense via natural language (Gemini) |
| GET | `/analytics/summary` | Monthly income/expense/savings summary |
| GET | `/analytics/trend` | 6-month spending trend |
| GET | `/analytics/alerts` | List spending alerts |
| GET | `/analytics/budgets` | List budget goals |
| POST | `/analytics/budgets` | Create or update a budget |

---

## Academic Context

- **Module:** 6BUIS007C — Business Information Systems Project
- **Institution:** Westminster International University in Tashkent (WIUT)
- **Supervisor:** Shirin Primkulova
- **Student ID:** 00016042
- **Academic Year:** 2025–2026

---

## License

This project was developed for academic purposes as part of a BSc final year project.
