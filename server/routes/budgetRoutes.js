const express = require('express');
const { body } = require('express-validator');
const { saveBudget, getBudgets } = require('../controllers/budgetController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getBudgets);

router.post(
  '/',
  [
    body('category').isMongoId().withMessage('Valid category is required'),
    body('month')
      .isInt({ min: 1, max: 12 })
      .withMessage('Month must be between 1 and 12'),
    body('year')
      .isInt({ min: 2000, max: 2100 })
      .withMessage('Valid year is required'),
    body('limitAmount')
      .isFloat({ min: 1 })
      .withMessage('Limit amount must be at least 1'),
  ],
  handleValidation,
  saveBudget
);

module.exports = router;
