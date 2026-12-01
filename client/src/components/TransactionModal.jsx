import { useEffect, useState } from 'react';
import Alert from './Alert';
import './TransactionModal.css';

const todayString = () => new Date().toISOString().split('T')[0];

export default function TransactionModal({
  isOpen,
  onClose,
  onSave,
  categories,
  editingTx,
}) {
  const [type, setType] = useState('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(todayString());
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [note, setNote] = useState('');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringDay, setRecurringDay] = useState(new Date().getDate());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!isOpen) return;

    setError('');
    if (editingTx) {
      const txDate = editingTx.date
        ? new Date(editingTx.date).toISOString().split('T')[0]
        : todayString();

      setType(editingTx.type || 'expense');
      setAmount(String(editingTx.amount || ''));
      setCategory(editingTx.category?._id || editingTx.category || '');
      setDate(txDate);
      setPaymentMethod(editingTx.paymentMethod || 'upi');
      setNote(editingTx.note || '');
      setIsRecurring(Boolean(editingTx.isRecurring));
      setRecurringDay(editingTx.recurringDay || new Date(txDate).getDate());
    } else {
      const defaultType = 'expense';
      const defaultCat = categories.find((c) => c.type === defaultType);
      setType(defaultType);
      setAmount('');
      setCategory(defaultCat ? defaultCat._id : '');
      setDate(todayString());
      setPaymentMethod('upi');
      setNote('');
      setIsRecurring(false);
      setRecurringDay(new Date().getDate());
    }
  }, [isOpen, editingTx, categories]);

  const handleTypeChange = (newType) => {
    setType(newType);
    const matching = categories.filter((c) => c.type === newType);
    setCategory(matching.length > 0 ? matching[0]._id : '');
    if (newType === 'income') {
      setIsRecurring(false);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const numericAmount = Number(amount);
    if (!numericAmount || numericAmount <= 0) {
      setError('Amount must be greater than 0.');
      return;
    }

    if (!category) {
      setError('Please select a category.');
      return;
    }

    if (!date) {
      setError('Please select a date.');
      return;
    }

    const dayNum = Number(recurringDay);
    if (isRecurring && (dayNum < 1 || dayNum > 31)) {
      setError('Recurring day must be between 1 and 31.');
      return;
    }

    try {
      setSaving(true);
      await onSave({
        type,
        amount: numericAmount,
        category,
        date,
        paymentMethod,
        note: note.trim(),
        isRecurring: type === 'expense' ? isRecurring : false,
        recurringDay: type === 'expense' && isRecurring ? dayNum : null,
      });
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{editingTx ? 'Edit Transaction' : 'Add Transaction'}</h2>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            ×
          </button>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tx-type">Type</label>
              <select
                id="tx-type"
                className="form-control"
                value={type}
                onChange={(e) => handleTypeChange(e.target.value)}
              >
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tx-amount">Amount</label>
              <input
                id="tx-amount"
                type="number"
                step="0.01"
                min="0.01"
                className="form-control"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="tx-category">Category</label>
              <select
                id="tx-category"
                className="form-control"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
              >
                {filteredCategories.length === 0 ? (
                  <option value="">No {type} categories</option>
                ) : (
                  filteredCategories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tx-date">Date</label>
              <input
                id="tx-date"
                type="date"
                className="form-control"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="tx-payment">Payment Method</label>
            <select
              id="tx-payment"
              className="form-control"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="upi">UPI</option>
              <option value="card">Card</option>
              <option value="cash">Cash</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="tx-note">Note</label>
            <input
              id="tx-note"
              type="text"
              className="form-control"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional description (e.g. Lunch, Rent)"
            />
          </div>

          {type === 'expense' && (
            <div className="recurring-box">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={isRecurring}
                  onChange={(e) => setIsRecurring(e.target.checked)}
                />
                <span>Repeat this expense every month</span>
              </label>

              {isRecurring && (
                <div className="recurring-day-row">
                  <label htmlFor="tx-recurring-day">Day of month (1-31):</label>
                  <input
                    id="tx-recurring-day"
                    type="number"
                    min="1"
                    max="31"
                    className="form-control recurring-day-input"
                    value={recurringDay}
                    onChange={(e) => setRecurringDay(e.target.value)}
                  />
                </div>
              )}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingTx ? 'Update' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
