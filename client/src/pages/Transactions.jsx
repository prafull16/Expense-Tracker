import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Alert from '../components/Alert';
import TransactionModal from '../components/TransactionModal';
import './Transactions.css';

export default function Transactions() {
  const { user } = useAuth();
  const currency = user?.currency || '₹';

  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Pagination & filters
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [category, setCategory] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);

  // Category manager state
  const [showCategories, setShowCategories] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatType, setNewCatType] = useState('expense');

  const fetchCategories = useCallback(async () => {
    try {
      const res = await api.get('/categories');
      setCategories(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load categories.');
    }
  }, []);

  const fetchTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (type) params.type = type;
      if (category) params.category = category;
      if (from) params.from = from;
      if (to) params.to = to;

      const res = await api.get('/transactions', { params });
      setTransactions(res.data.transactions);
      setTotal(res.data.total);
      setTotalPages(res.data.totalPages);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [page, search, type, category, from, to]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchTransactions();
  }, [fetchTransactions]);

  const handleSaveTransaction = async (payload) => {
    if (editingTx) {
      await api.put(`/transactions/${editingTx._id}`, payload);
      setSuccess('Transaction updated.');
    } else {
      await api.post('/transactions', payload);
      setSuccess('Transaction added.');
    }
    setEditingTx(null);
    fetchTransactions();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this transaction?')) {
      return;
    }

    try {
      setError('');
      await api.delete(`/transactions/${id}`);
      setSuccess('Transaction deleted.');
      fetchTransactions();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete transaction.');
    }
  };

  const handleExportCSV = async () => {
    try {
      setError('');
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (type) params.type = type;
      if (category) params.category = category;
      if (from) params.from = from;
      if (to) params.to = to;

      const res = await api.get('/transactions/export', {
        params,
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'transactions.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export CSV.');
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    setError('');
    if (!newCatName.trim()) {
      setError('Category name is required.');
      return;
    }

    try {
      await api.post('/categories', {
        name: newCatName.trim(),
        type: newCatType,
      });
      setNewCatName('');
      setSuccess('Category added.');
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add category.');
    }
  };

  const handleDeleteCategory = async (catId) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      setError('');
      await api.delete(`/categories/${catId}`);
      setSuccess('Category deleted.');
      fetchCategories();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete category.');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setType('');
    setCategory('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString();
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1 className="page-title">Transactions</h1>
        <div className="tx-header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => setShowCategories((prev) => !prev)}
          >
            {showCategories ? 'Hide Categories' : 'Manage Categories'}
          </button>
          <button type="button" className="btn btn-outline" onClick={handleExportCSV}>
            Export CSV
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setEditingTx(null);
              setModalOpen(true);
            }}
          >
            + Add Transaction
          </button>
        </div>
      </div>

      <Alert type="error" message={error} onClose={() => setError('')} />
      <Alert type="success" message={success} onClose={() => setSuccess('')} />

      {showCategories && (
        <div className="card category-panel">
          <h2 className="section-heading">Manage Categories</h2>
          <form className="category-form" onSubmit={handleAddCategory}>
            <input
              type="text"
              className="form-control"
              placeholder="New category name"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
            />
            <select
              className="form-control"
              value={newCatType}
              onChange={(e) => setNewCatType(e.target.value)}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
            <button type="submit" className="btn btn-primary">
              Add
            </button>
          </form>

          <div className="category-chips">
            {categories.map((cat) => (
              <span key={cat._id} className="category-chip">
                <span>
                  {cat.name} ({cat.type})
                </span>
                <button
                  type="button"
                  className="chip-delete"
                  onClick={() => handleDeleteCategory(cat._id)}
                  title="Delete category"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="card filter-card">
        <div className="filter-grid">
          <input
            type="text"
            className="form-control"
            placeholder="Search note or category..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />

          <select
            className="form-control"
            value={type}
            onChange={(e) => {
              setType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Types</option>
            <option value="income">Income</option>
            <option value="expense">Expense</option>
          </select>

          <select
            className="form-control"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name} ({cat.type})
              </option>
            ))}
          </select>

          <input
            type="date"
            className="form-control"
            value={from}
            onChange={(e) => {
              setFrom(e.target.value);
              setPage(1);
            }}
            title="From date"
          />

          <input
            type="date"
            className="form-control"
            value={to}
            onChange={(e) => {
              setTo(e.target.value);
              setPage(1);
            }}
            title="To date"
          />

          <button type="button" className="btn btn-outline" onClick={resetFilters}>
            Reset
          </button>
        </div>
      </div>

      <div className="card table-card">
        {loading ? (
          <p className="loading-text">Loading...</p>
        ) : transactions.length === 0 ? (
          <p className="empty-text">No transactions found.</p>
        ) : (
          <>
            <div className="table-responsive">
              <table className="tx-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Category</th>
                    <th>Note</th>
                    <th>Method</th>
                    <th>Type</th>
                    <th className="text-right">Amount</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx._id}>
                      <td>{formatDate(tx.date)}</td>
                      <td>
                        {tx.category?.name || 'Uncategorized'}
                        {tx.isRecurring && (
                          <span className="recurring-tag">Monthly</span>
                        )}
                      </td>
                      <td>{tx.note || '-'}</td>
                      <td className="uppercase">{tx.paymentMethod}</td>
                      <td>
                        <span className={`type-badge type-${tx.type}`}>
                          {tx.type}
                        </span>
                      </td>
                      <td
                        className={`text-right amount-cell ${
                          tx.type === 'income' ? 'amount-income' : 'amount-expense'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {currency}
                        {tx.amount.toFixed(2)}
                      </td>
                      <td className="text-right actions-cell">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setEditingTx(tx);
                            setModalOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(tx._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <span className="pagination-info">
                Page {page} of {totalPages} ({total} total)
              </span>
              <div className="pagination-buttons">
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      <TransactionModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
        categories={categories}
        editingTx={editingTx}
      />
    </div>
  );
}
