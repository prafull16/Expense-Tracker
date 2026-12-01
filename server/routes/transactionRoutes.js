const express = require('express');
const { body, param } = require('express-validator');
const {
  createTransaction,
  getTransactions,
  updateTransaction,
  deleteTransaction,
  exportTransactions,
} = require('../controllers/transactionController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

// Keep /export above /:id routes
router.get('/export', exportTransactions);

router.get('/', getTransactions);

router.post(
  '/',
  [
    body('type')
      .isIn(['income', 'expense'])
      .withMessage('Type must be income or expense'),
    body('amount')
      .isFloat({ gt: 0 })
      .withMessage('Amount must be greater than 0'),
    body('category').isMongoId().withMessage('Valid category is required'),
    body('date').optional().isISO8601().withMessage('Invalid date format'),
    body('paymentMethod')
      .optional()
      .isIn(['cash', 'card', 'upi'])
      .withMessage('Payment method must be cash, card, or upi'),
    body('isRecurring')
      .optional()
      .isBoolean()
      .withMessage('isRecurring must be true or false'),
    body('recurringDay')
      .optional({ values: 'null' })
      .isInt({ min: 1, max: 31 })
      .withMessage('Recurring day must be between 1 and 31'),
  ],
  handleValidation,
  createTransaction
);

router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid transaction ID'),
    body('type')
      .optional()
      .isIn(['income', 'expense'])
      .withMessage('Type must be income or expense'),
    body('amount')
      .optional()
      .isFloat({ gt: 0 })
      .withMessage('Amount must be greater than 0'),
    body('category')
      .optional()
      .isMongoId()
      .withMessage('Valid category is required'),
    body('date').optional().isISO8601().withMessage('Invalid date format'),
    body('paymentMethod')
      .optional()
      .isIn(['cash', 'card', 'upi'])
      .withMessage('Payment method must be cash, card, or upi'),
    body('isRecurring')
      .optional()
      .isBoolean()
      .withMessage('isRecurring must be true or false'),
    body('recurringDay')
      .optional({ values: 'null' })
      .isInt({ min: 1, max: 31 })
      .withMessage('Recurring day must be between 1 and 31'),
  ],
  handleValidation,
  updateTransaction
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid transaction ID')],
  handleValidation,
  deleteTransaction
);

module.exports = router;
