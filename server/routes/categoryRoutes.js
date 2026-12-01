const express = require('express');
const { body, param } = require('express-validator');
const {
  getCategories,
  createCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getCategories);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Category name is required'),
    body('type')
      .isIn(['income', 'expense'])
      .withMessage('Type must be income or expense'),
  ],
  handleValidation,
  createCategory
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid category ID')],
  handleValidation,
  deleteCategory
);

module.exports = router;
