import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import './Budgets.css';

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

export default function Budgets() {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [budgets, setBudgets] = useState([]);
  const [expenseCategories, setExpenseCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [limitAmount, setLimitAmount] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      const expensesOnly = res.data.filter((c) => c.type === 'expense');
      setExpenseCategories(expensesOnly);
      if (expensesOnly.length > 0) {
        setSelectedCategory((prev) => prev || expensesOnly[0]._id);
      }
    } catch (err) {
      setError('Failed to load categories.');
    }
  }, []);

  const fetchBudgets = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/budgets', { params: { month, year } });
      setBudgets(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load budgets.');
    } finally {
      setLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchBudgets();
  }, [fetchBudgets]);

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const numericLimit = Number(limitAmount);
    if (!selectedCategory) {
      setError('Please select a category.');
      return;
    }
    if (!numericLimit || numericLimit < 1) {
      setError('Budget limit must be at least 1.');
      return;
    }

    try {
      setSaving(true);
      await api.post('/budgets', {
        category: selectedCategory,
        month,
        year,
        limitAmount: numericLimit,
      });
      setSuccess('Budget saved.');
      setLimitAmount('');
      fetchBudgets();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save budget.');
    } finally {
      setSaving(false);
    }
  };

  const yearOptions = [];
  for (let y = now.getFullYear() - 2; y <= now.getFullYear() + 1; y += 1) {
    yearOptions.push(y);
  }

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Monthly Budgets</h1>
        <div className="budget-period-selects">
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
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card budget-form-card">
        <h2 className="budget-section-title">
          Set Budget for {MONTHS[month - 1]} {year}
        </h2>
        <form className="budget-form" onSubmit={handleSaveBudget}>
          <div className="form-group">
            <label htmlFor="budget-category">Expense Category</label>
            <select
              id="budget-category"
              className="form-control"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              {expenseCategories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="budget-limit">Monthly Limit ({currency})</label>
            <input
              id="budget-limit"
              type="number"
              min="1"
              step="1"
              className="form-control"
              placeholder="e.g. 5000"
              value={limitAmount}
              onChange={(e) => setLimitAmount(e.target.value)}
              required
            />
          </div>

          <div className="budget-submit-wrap">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Budget'}
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="budget-section-title">
          Budget Progress ({MONTHS[month - 1]} {year})
        </h2>

        {loading ? (
          <p className="loading-text">Loading...</p>
        ) : budgets.length === 0 ? (
          <p className="budget-empty">
            No budgets set for {MONTHS[month - 1]} {year}. Use the form above to add one.
          </p>
        ) : (
          <div className="budget-list">
            {budgets.map((b) => {
              const barWidth = Math.min(100, b.percentUsed);
              return (
                <div key={b._id} className="budget-item">
                  <div className="budget-item-header">
                    <div>
                      <strong>{b.category?.name || 'Category'}</strong>
                      {b.status === 'exceeded' && (
                        <span className="budget-badge badge-exceeded">
                          Limit exceeded!
                        </span>
                      )}
                      {b.status === 'warning' && (
                        <span className="budget-badge badge-warning">
                          Warning: 80%+ used
                        </span>
                      )}
                    </div>
                    <div className="budget-amounts">
                      <span>
                        {currency}
                        {b.spent.toFixed(2)} / {currency}
                        {b.limitAmount.toFixed(2)} ({b.percentUsed}%)
                      </span>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setSelectedCategory(b.category?._id || '');
                          setLimitAmount(String(b.limitAmount));
                        }}
                      >
                        Edit
                      </button>
                    </div>
                  </div>

                  <div className="progress-track">
                    <div
                      className={`progress-fill status-${b.status}`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
