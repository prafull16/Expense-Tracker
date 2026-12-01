const Transaction = require('../models/Transaction');

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

// GET /api/analytics/summary?month=&year=
const getSummary = async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // Aggregate total income and total expense for the selected month
    const totals = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
        },
      },
    ]);

    let totalIncome = 0;
    let totalExpense = 0;

    totals.forEach((item) => {
      if (item._id === 'income') totalIncome = item.total;
      if (item._id === 'expense') totalExpense = item.total;
    });

    return res.json({
      month,
      year,
      totalIncome,
      totalExpense,
      savings: totalIncome - totalExpense,
    });
  } catch (error) {
    console.error('Analytics summary error:', error);
    return res.status(500).json({ message: 'Server error fetching summary' });
  }
};

// GET /api/analytics/by-category?month=&year=
const getByCategory = async (req, res) => {
  try {
    const now = new Date();
    const month = parseInt(req.query.month, 10) || now.getMonth() + 1;
    const year = parseInt(req.query.year, 10) || now.getFullYear();

    const startDate = new Date(year, month - 1, 1, 0, 0, 0, 0);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);

    // Group expenses by category, join category name, and sort highest first
    const categories = await Transaction.aggregate([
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
          total: { $sum: '$amount' },
        },
      },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      {
        $unwind: {
          path: '$categoryInfo',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: '$_id',
          name: { $ifNull: ['$categoryInfo.name', 'Uncategorized'] },
          total: 1,
        },
      },
      {
        $sort: { total: -1 },
      },
    ]);

    return res.json(categories);
  } catch (error) {
    console.error('Analytics by-category error:', error);
    return res.status(500).json({ message: 'Server error fetching category analytics' });
  }
};

// GET /api/analytics/monthly-trend?year=
const getMonthlyTrend = async (req, res) => {
  try {
    const year = parseInt(req.query.year, 10) || new Date().getFullYear();

    const startDate = new Date(year, 0, 1, 0, 0, 0, 0);
    const endDate = new Date(year, 11, 31, 23, 59, 59, 999);

    // Group transactions by month number (1-12) and type (income/expense)
    const rawTrend = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
          date: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            type: '$type',
          },
          total: { $sum: '$amount' },
        },
      },
      {
        $sort: { '_id.month': 1 },
      },
    ]);

    // Build all 12 months so the chart displays a full-year timeline
    const trend = MONTH_NAMES.map((label, index) => ({
      month: index + 1,
      label,
      income: 0,
      expense: 0,
    }));

    rawTrend.forEach((item) => {
      const monthIndex = item._id.month - 1;
      if (trend[monthIndex]) {
        if (item._id.type === 'income') {
          trend[monthIndex].income = item.total;
        } else if (item._id.type === 'expense') {
          trend[monthIndex].expense = item.total;
        }
      }
    });

    return res.json(trend);
  } catch (error) {
    console.error('Analytics monthly-trend error:', error);
    return res.status(500).json({ message: 'Server error fetching monthly trend' });
  }
};

// GET /api/analytics/recent
const getRecent = async (req, res) => {
  try {
    const recent = await Transaction.aggregate([
      {
        $match: {
          user: req.user._id,
        },
      },
      {
        $sort: { date: -1, createdAt: -1 },
      },
      {
        $limit: 5,
      },
      {
        $lookup: {
          from: 'categories',
          localField: 'category',
          foreignField: '_id',
          as: 'categoryInfo',
        },
      },
      {
        $unwind: {
          path: '$categoryInfo',
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          type: 1,
          amount: 1,
          date: 1,
          note: 1,
          paymentMethod: 1,
          isRecurring: 1,
          category: {
            _id: '$categoryInfo._id',
            name: { $ifNull: ['$categoryInfo.name', 'Uncategorized'] },
            type: '$categoryInfo.type',
          },
        },
      },
    ]);

    return res.json(recent);
  } catch (error) {
    console.error('Analytics recent error:', error);
    return res.status(500).json({ message: 'Server error fetching recent transactions' });
  }
};

module.exports = {
  getSummary,
  getByCategory,
  getMonthlyTrend,
  getRecent,
};
