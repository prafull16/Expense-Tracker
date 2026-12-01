const Budget = require('../models/Budget');
const Category = require('../models/Category');
const Transaction = require('../models/Transaction');

// POST /api/budgets (create or update)
const saveBudget = async (req, res) => {
  try {
    const { category, month, year, limitAmount } = req.body;

    const categoryDoc = await Category.findOne({
      _id: category,
      user: req.user._id,
    });

    if (!categoryDoc) {
      return res.status(404).json({ message: 'Category not found' });
    }

    if (categoryDoc.type !== 'expense') {
      return res.status(400).json({
        message: 'Budgets can only be set for expense categories',
      });
    }

    const budget = await Budget.findOneAndUpdate(
      {
        user: req.user._id,
        category: categoryDoc._id,
        month: Number(month),
        year: Number(year),
      },
      {
        limitAmount: Number(limitAmount),
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    ).populate('category', 'name type');

    return res.status(200).json(budget);
  } catch (error) {
    console.error('Save budget error:', error);
    return res.status(500).json({ message: 'Server error saving budget' });
  }
};

// GET /api/budgets?month=&year=
const getBudgets = async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    if (month < 1 || month > 12) {
      return res.status(400).json({ message: 'Month must be between 1 and 12' });
    }

    const budgets = await Budget.find({
      user: req.user._id,
      month,
      year,
    })
      .populate('category', 'name type')
      .sort({ createdAt: 1 });

    // Date range for the requested month/year
    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // Sum all expenses per category for this month
    const spendingByCategory = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          type: 'expense',
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$category',
          spent: { $sum: '$amount' },
        },
      },
    ]);

    const spentMap = {};
    spendingByCategory.forEach((item) => {
      spentMap[item._id.toString()] = item.spent;
    });

    // Attach spent, percentage used, and alert status to each budget
    const result = budgets.map((budget) => {
      const catId = budget.category ? budget.category._id.toString() : '';
      const spent = spentMap[catId] || 0;
      const percentUsed = Math.round((spent / budget.limitAmount) * 100);

      let status = 'normal';
      if (percentUsed >= 100) {
        status = 'exceeded';
      } else if (percentUsed >= 80) {
        status = 'warning';
      }

      return {
        _id: budget._id,
        category: budget.category,
        month: budget.month,
        year: budget.year,
        limitAmount: budget.limitAmount,
        spent,
        percentUsed,
        status,
      };
    });

    return res.json(result);
  } catch (error) {
    console.error('Get budgets error:', error);
    return res.status(500).json({ message: 'Server error fetching budgets' });
  }
};

module.exports = { saveBudget, getBudgets };
