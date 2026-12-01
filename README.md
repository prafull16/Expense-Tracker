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

