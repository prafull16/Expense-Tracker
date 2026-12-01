const Category = require('../models/Category');
const Transaction = require('../models/Transaction');
const Budget = require('../models/Budget');

// GET /api/categories
const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ user: req.user._id }).sort({
      type: 1,
      name: 1,
    });
    return res.json(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    return res.status(500).json({ message: 'Server error fetching categories' });
  }
};

// POST /api/categories
const createCategory = async (req, res) => {
  try {
    const { name, type } = req.body;
    const trimmedName = name.trim();

    const existing = await Category.findOne({
      user: req.user._id,
      type,
      name: { $regex: new RegExp(`^${trimmedName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
    });

    if (existing) {
      return res.status(400).json({ message: 'Category already exists' });
    }

    const category = await Category.create({
      user: req.user._id,
      name: trimmedName,
      type,
    });

    return res.status(201).json(category);
  } catch (error) {
    console.error('Create category error:', error);
    return res.status(500).json({ message: 'Server error creating category' });
  }
};

// DELETE /api/categories/:id
const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    const hasTransactions = await Transaction.exists({
      user: req.user._id,
      category: category._id,
    });
    if (hasTransactions) {
      return res.status(400).json({
        message: 'Cannot delete a category that is used by existing transactions',
      });
    }

    const hasBudgets = await Budget.exists({
      user: req.user._id,
      category: category._id,
    });
    if (hasBudgets) {
      return res.status(400).json({
        message: 'Cannot delete a category that has a budget set',
      });
    }

    await category.deleteOne();
    return res.json({ message: 'Category deleted' });
  } catch (error) {
    console.error('Delete category error:', error);
    return res.status(500).json({ message: 'Server error deleting category' });
  }
};

module.exports = { getCategories, createCategory, deleteCategory };
