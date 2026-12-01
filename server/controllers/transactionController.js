const mongoose = require('mongoose');
const { Parser } = require('json2csv');
const Transaction = require('../models/Transaction');
const Category = require('../models/Category');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseDateBoundary = (value, isEndOfDay) => {
  // Parse YYYY-MM-DD in local time so filters match user-selected calendar dates
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Date(`${value}T${isEndOfDay ? '23:59:59.999' : '00:00:00.000'}`);
  }
  const parsed = new Date(value);
  if (isEndOfDay) {
    parsed.setHours(23, 59, 59, 999);
  } else {
    parsed.setHours(0, 0, 0, 0);
  }
  return parsed;
};

const buildTransactionFilter = async (userId, query) => {
  const filter = { user: userId };

  if (query.type === 'income' || query.type === 'expense') {
    filter.type = query.type;
  }

  if (query.category && mongoose.Types.ObjectId.isValid(query.category)) {
    filter.category = query.category;
  }

  if (query.from || query.to) {
    filter.date = {};
    if (query.from) {
      filter.date.$gte = parseDateBoundary(query.from, false);
    }
    if (query.to) {
      filter.date.$lte = parseDateBoundary(query.to, true);
    }
  }

  if (query.search && query.search.trim() !== '') {
    const searchRegex = new RegExp(escapeRegex(query.search.trim()), 'i');
    const matchingCategories = await Category.find({
      user: userId,
      name: searchRegex,
    }).select('_id');

    const categoryIds = matchingCategories.map((cat) => cat._id);

    filter.$or = [
      { note: searchRegex },
      { category: { $in: categoryIds } },
    ];
  }

  return filter;
};

// POST /api/transactions
const createTransaction = async (req, res) => {
  try {
    const {
      type,
      amount,
      category,
      date,
      note,
      paymentMethod,
      isRecurring,
      recurringDay,
    } = req.body;

    const categoryDoc = await Category.findOne({
      _id: category,
      user: req.user._id,
    });

    if (!categoryDoc) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (categoryDoc.type !== type) {
      return res.status(400).json({
        message: 'Category type does not match transaction type',
      });
    }

    const txDate = date ? new Date(date) : new Date();
    const recurringEnabled = type === 'expense' && Boolean(isRecurring);
    const dayOfMonth = recurringEnabled
      ? Number(recurringDay) || txDate.getDate()
      : null;

    const transaction = await Transaction.create({
      user: req.user._id,
      type,
      amount: Number(amount),
      category: categoryDoc._id,
      date: txDate,
      note: note ? note.trim() : '',
      paymentMethod: paymentMethod || 'upi',
      isRecurring: recurringEnabled,
      recurringDay: dayOfMonth,
    });

    await transaction.populate('category', 'name type');
    return res.status(201).json(transaction);
  } catch (error) {
    console.error('Create transaction error:', error);
    return res.status(500).json({ message: 'Server error creating transaction' });
  }
};

// GET /api/transactions
const getTransactions = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 10));
    const skip = (page - 1) * limit;

    const filter = await buildTransactionFilter(req.user._id, req.query);

    const [total, transactions] = await Promise.all([
      Transaction.countDocuments(filter),
      Transaction.find(filter)
        .populate('category', 'name type')
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return res.json({
      transactions,
      total,
      page,
      totalPages,
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    return res.status(500).json({ message: 'Server error fetching transactions' });
  }
};

// PUT /api/transactions/:id
const updateTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const nextType = req.body.type || transaction.type;
    const nextCategoryId = req.body.category || transaction.category;

    const categoryDoc = await Category.findOne({
      _id: nextCategoryId,
      user: req.user._id,
    });

    if (!categoryDoc) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (categoryDoc.type !== nextType) {
      return res.status(400).json({
        message: 'Category type does not match transaction type',
      });
    }

    transaction.type = nextType;
    transaction.category = categoryDoc._id;

    if (req.body.amount !== undefined) {
      transaction.amount = Number(req.body.amount);
    }
    if (req.body.date !== undefined) {
      transaction.date = new Date(req.body.date);
    }
    if (req.body.note !== undefined) {
      transaction.note = req.body.note.trim();
    }
    if (req.body.paymentMethod !== undefined) {
      transaction.paymentMethod = req.body.paymentMethod;
    }

    if (req.body.isRecurring !== undefined || req.body.type !== undefined) {
      const recurringEnabled =
        nextType === 'expense' &&
        (req.body.isRecurring !== undefined
          ? Boolean(req.body.isRecurring)
          : transaction.isRecurring);

      transaction.isRecurring = recurringEnabled;
      transaction.recurringDay = recurringEnabled
        ? Number(req.body.recurringDay) ||
          transaction.recurringDay ||
          transaction.date.getDate()
        : null;
    } else if (req.body.recurringDay !== undefined && transaction.isRecurring) {
      transaction.recurringDay = Number(req.body.recurringDay);
    }

    await transaction.save();
    await transaction.populate('category', 'name type');

    return res.json(transaction);
  } catch (error) {
    console.error('Update transaction error:', error);
    return res.status(500).json({ message: 'Server error updating transaction' });
  }
};

// DELETE /api/transactions/:id
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    return res.json({ message: 'Transaction deleted' });
  } catch (error) {
    console.error('Delete transaction error:', error);
    return res.status(500).json({ message: 'Server error deleting transaction' });
  }
};

// GET /api/transactions/export
const exportTransactions = async (req, res) => {
  try {
    const filter = await buildTransactionFilter(req.user._id, req.query);
    const transactions = await Transaction.find(filter)
      .populate('category', 'name type')
      .sort({ date: -1, createdAt: -1 });

    const rows = transactions.map((tx) => ({
      Date: new Date(tx.date).toISOString().split('T')[0],
      Type: tx.type,
      Category: tx.category ? tx.category.name : 'Uncategorized',
      Amount: tx.amount,
      'Payment Method': tx.paymentMethod,
      Note: tx.note || '',
      Recurring: tx.isRecurring ? `Yes (Day ${tx.recurringDay})` : 'No',
    }));

    const fields = [
      'Date',
      'Type',
      'Category',
      'Amount',
      'Payment Method',
      'Note',
      'Recurring',
    ];
    const parser = new Parser({ fields });
    const csv = parser.parse(rows);

    res.header('Content-Type', 'text/csv');
    res.attachment('transactions.csv');
    return res.send(csv);
  } catch (error) {
    console.error('Export transactions error:', error);
    return res.status(500).json({ message: 'Server error exporting CSV' });
  }
};

module.exports = {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
  exportTransactions,
};
