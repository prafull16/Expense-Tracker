import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import './Dashboard.css';

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const PIE_COLORS = [
  '#2563eb',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#6b7280',
];

export default function Dashboard() {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    savings: 0,
  });
  const [byCategory, setByCategory] = useState([]);
  const [monthlyTrend, setMonthlyTrend] = useState([]);
  const [recent, setRecent] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const [summaryRes, catRes, trendRes, recentRes, budgetsRes] =
        await Promise.all([
          api.get('/analytics/summary', { params: { month, year } }),
          api.get('/analytics/by-category', { params: { month, year } }),
          api.get('/analytics/monthly-trend', { params: { year } }),
          api.get('/analytics/recent'),
          api.get('/budgets', { params: { month, year } }),
        ]);

      setSummary(summaryRes.data);
      setByCategory(catRes.data);
      setMonthlyTrend(trendRes.data);
      setRecent(recentRes.data);
      setBudgets(budgetsRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const yearOptions = [];
  for (let y = now.getFullYear() - 2; y <= now.getFullYear() + 1; y += 1) {
    yearOptions.push(y);
  }

  const exceededBudgets = budgets.filter((b) => b.percentUsed >= 100);
  const warningBudgets = budgets.filter(
    (b) => b.percentUsed >= 80 && b.percentUsed < 100
  );

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <div className="dashboard-filters">
          <select
            className="form-control"
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
          >
            {MONTHS.map((label, idx) => (
              <option key={label} value={idx + 1}>
                {label}
              </option>
            ))}
          </select>
          <select
            className="form-control"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />

      {loading ? (
        <p className="loading-text">Loading...</p>
      ) : (
        <>
          {(exceededBudgets.length > 0 || warningBudgets.length > 0) && (
            <div className="budget-alerts-stack">
              {exceededBudgets.map((b) => (
                <Alert
                  key={b._id}
                  type="error"
                  message={`Budget limit exceeded for ${b.category?.name}: spent ${currency}${b.spent.toFixed(2)} of ${currency}${b.limitAmount.toFixed(2)} (${b.percentUsed}%).`}
                />
              ))}
              {warningBudgets.map((b) => (
                <Alert
                  key={b._id}
                  type="warning"
                  message={`Budget warning for ${b.category?.name}: ${b.percentUsed}% used (${currency}${b.spent.toFixed(2)} of ${currency}${b.limitAmount.toFixed(2)}).`}
                />
              ))}
            </div>
          )}

          <div className="summary-grid">
            <div className="card summary-card">
              <span className="summary-label">Total Income</span>
              <span className="summary-value income-value">
                {currency}
                {summary.totalIncome.toFixed(2)}
              </span>
            </div>

            <div className="card summary-card">
              <span className="summary-label">Total Expense</span>
              <span className="summary-value expense-value">
                {currency}
                {summary.totalExpense.toFixed(2)}
              </span>
            </div>

            <div className="card summary-card">
              <span className="summary-label">Savings</span>
              <span
                className={`summary-value ${
                  summary.savings >= 0 ? 'savings-positive' : 'expense-value'
                }`}
              >
                {currency}
                {summary.savings.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="charts-grid">
            <div className="card chart-card">
              <h2 className="card-heading">
                Expenses by Category ({MONTHS[month - 1]} {year})
              </h2>
              {byCategory.length === 0 ? (
                <p className="empty-chart-text">
                  No expenses recorded for this month.
                </p>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                      <Pie
                        data={byCategory}
                        dataKey="total"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        label
                      >
                        {byCategory.map((entry, idx) => (
                          <Cell
                            key={entry.categoryId || entry.name}
                            fill={PIE_COLORS[idx % PIE_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => `${currency}${Number(value).toFixed(2)}`}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="card chart-card">
              <h2 className="card-heading">Monthly Trend ({year})</h2>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={monthlyTrend}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis />
                    <Tooltip
                      formatter={(value) => `${currency}${Number(value).toFixed(2)}`}
                    />
                    <Legend />
                    <Bar dataKey="income" name="Income" fill="#059669" />
                    <Bar dataKey="expense" name="Expense" fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="bottom-grid">
            <div className="card">
              <div className="card-heading-row">
                <h2 className="card-heading">Budget Progress</h2>
                <Link to="/budgets" className="small-link">
                  Manage Budgets
                </Link>
              </div>

              {budgets.length === 0 ? (
                <p className="empty-chart-text">
                  No budgets set for {MONTHS[month - 1]} {year}.
                </p>
              ) : (
                <div className="dash-budget-list">
                  {budgets.map((b) => (
                    <div key={b._id} className="dash-budget-item">
                      <div className="dash-budget-top">
                        <span>{b.category?.name || 'Category'}</span>
                        <span>
                          {currency}
                          {b.spent.toFixed(0)} / {currency}
                          {b.limitAmount.toFixed(0)} ({b.percentUsed}%)
                        </span>
                      </div>
                      <div className="dash-progress-track">
                        <div
                          className={`dash-progress-fill status-${b.status}`}
                          style={{ width: `${Math.min(100, b.percentUsed)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card">
              <div className="card-heading-row">
                <h2 className="card-heading">Recent Transactions</h2>
                <Link to="/transactions" className="small-link">
                  View All
                </Link>
              </div>

              {recent.length === 0 ? (
                <p className="empty-chart-text">No transactions yet.</p>
              ) : (
                <ul className="recent-list">
                  {recent.map((tx) => (
                    <li key={tx._id} className="recent-item">
                      <div>
                        <div className="recent-cat">
                          {tx.category?.name || 'Uncategorized'}
                        </div>
                        <div className="recent-meta">
                          {new Date(tx.date).toLocaleDateString()}
                          {tx.note ? ` · ${tx.note}` : ''}
                        </div>
                      </div>
                      <span
                        className={`recent-amount ${
                          tx.type === 'income' ? 'income-value' : 'expense-value'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {currency}
                        {tx.amount.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
