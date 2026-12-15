const express = require('express');
const {
  getTransactions,
  redeemReward,
  exportTransactionsCsv,
} = require('../controllers/transactionController');
const { protect, requireAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', getTransactions);
router.get('/export', requireAdmin, exportTransactionsCsv);
router.post('/redeem', redeemReward);

module.exports = router;
