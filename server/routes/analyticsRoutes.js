const express = require('express');
const {
  getSummary,
  getByCategory,
  getMonthlyTrend,
  getRecent,
} = require('../controllers/analyticsController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/summary', getSummary);
router.get('/by-category', getByCategory);
router.get('/monthly-trend', getMonthlyTrend);
router.get('/recent', getRecent);

module.exports = router;
