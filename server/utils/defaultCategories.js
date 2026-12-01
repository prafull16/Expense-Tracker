const Category = require('../models/Category');

const DEFAULT_CATEGORIES = [
  { name: 'Food', type: 'expense' },
  { name: 'Travel', type: 'expense' },
  { name: 'Rent', type: 'expense' },
  { name: 'Shopping', type: 'expense' },
  { name: 'Bills', type: 'expense' },
  { name: 'Salary', type: 'income' },
];

const createDefaultCategories = async (userId) => {
  const docs = DEFAULT_CATEGORIES.map((cat) => ({
    user: userId,
    name: cat.name,
    type: cat.type,
  }));

  return Category.insertMany(docs);
};

module.exports = { DEFAULT_CATEGORIES, createDefaultCategories };
