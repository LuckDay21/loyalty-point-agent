const express = require('express');
const { getDashboardAnalytics } = require('../controllers/analyticsController');
const { protect, requireAdmin } = require('../middlewares/authMiddleware');
const { TIER_CONFIG } = require('../utils/tier');

const router = express.Router();

router.get('/tiers', (req, res) => {
  res.json(Object.values(TIER_CONFIG));
});

router.get('/dashboard', protect, requireAdmin, getDashboardAnalytics);

module.exports = router;
