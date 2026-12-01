# Expense Tracker with Analytics (MERN Stack)

A full-stack personal finance and expense tracking web application built with MongoDB, Express, React (Vite), and Node.js.

## Features

- **Authentication**: Register and login using JWT tokens stored in the `Authorization` header, with `bcrypt` password hashing.
- **Default & Custom Categories**: Automatically creates default categories (`Food`, `Travel`, `Rent`, `Shopping`, `Bills`, `Salary`) on registration, plus support for adding/deleting custom categories.
- **Transactions Management**: Add, edit, and delete income/expense transactions with amount, category, date, payment method (`cash`, `card`, `upi`), and note.
- **Search, Filter & Pagination**: Filter transactions by type, category, date range (`from` / `to`), and search text with paginated results.
- **CSV Export**: Download filtered transactions as a `.csv` file.
- **Monthly Budgets & Alerts**: Set monthly spending limits per expense category, track progress bars, and view warnings at `80%` and alerts when `100%` is exceeded.
- **Recurring Monthly Expenses**: Mark expenses as monthly recurring; a `node-cron` background job automatically creates new monthly entries on the configured day.
- **Analytics Dashboard**: View summary cards (Income, Expense, Savings), a category breakdown pie chart, a 12-month income vs. expense bar chart (Recharts), budget progress bars, and recent transactions.
- **Profile Settings**: Update your name, password, and preferred currency symbol.

## Tech Stack

- **Backend**: Node.js, Express, Mongoose, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `express-validator`, `cors`, `dotenv`, `node-cron`, `json2csv`
- **Frontend**: React (Vite), React Router, Axios, Context API, Recharts, Plain CSS

## Folder Structure

```text
expense-tracker/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── jobs/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── .env.example
│   ├── seed.js
│   └── server.js
└── client/
    ├── src/
    │   ├── components/
    │   ├── context/
    │   ├── pages/
    │   ├── services/
    │   ├── App.jsx
    │   └── main.jsx
    ├── .env.example
    └── vite.config.js
```

## Setup Instructions

### 1. Prerequisites
- Node.js (v18+ recommended)
- MongoDB running locally or a MongoDB Atlas connection URI

### 2. Backend Setup
```bash
cd server
npm install
cp .env.example .env
```
Update `server/.env` with your `MONGO_URI` and a strong `JWT_SECRET`.

Seed demo data (creates 1 demo user with 60 transactions across 6 months and 4 budgets):
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```
The API runs on `http://localhost:5000`.

### 3. Frontend Setup
```bash
cd client
npm install
cp .env.example .env
npm run dev
```
The React app runs on `http://localhost:5173`.

### Demo Credentials
- **Email**: `demo@example.com`
- **Password**: `password123`

## API Endpoints (`/api`)

### Auth
- `POST /api/auth/register` — Register a new user and create default categories
- `POST /api/auth/login` — Authenticate user and return JWT
- `GET /api/auth/me` — Get current logged-in user (protected)
- `PUT /api/auth/profile` — Update name, currency, or password (protected)

### Categories
- `GET /api/categories` — List user categories (protected)
- `POST /api/categories` — Create a new category (protected)
- `DELETE /api/categories/:id` — Delete an unused category (protected)

### Transactions
- `POST /api/transactions` — Create a transaction (protected)
- `GET /api/transactions` — List transactions with `?page=&limit=&type=&category=&from=&to=&search=` (protected)
- `PUT /api/transactions/:id` — Update a transaction (protected)
- `DELETE /api/transactions/:id` — Delete a transaction (protected)
- `GET /api/transactions/export` — Export matching transactions to CSV (protected)

### Budgets
- `POST /api/budgets` — Create or update a category budget for a month/year (protected)
- `GET /api/budgets?month=&year=` — Get budgets with `spent`, `percentUsed`, and `status` (protected)

### Analytics
- `GET /api/analytics/summary?month=&year=` — Total income, total expense, and savings (protected)
- `GET /api/analytics/by-category?month=&year=` — Expense totals grouped by category (protected)
- `GET /api/analytics/monthly-trend?year=` — Monthly income vs. expense for the year (protected)
- `GET /api/analytics/recent` — Last 5 transactions (protected)

## Challenges I Faced

- _Placeholder: Add notes here about challenges you encountered while building or testing this project (e.g., MongoDB aggregation pipelines, date-range filtering across timezones, or preventing duplicate recurring transactions)._
