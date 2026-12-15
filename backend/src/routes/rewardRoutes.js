const express = require('express');
const {
  getAllRewards,
  getRewardById,
  createReward,
  updateReward,
  deleteReward,
} = require('../controllers/rewardController');
const { protect, optionalAuth, requireAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getAllRewards);
router.get('/:id', optionalAuth, getRewardById);
router.post('/', protect, requireAdmin, createReward);
router.put('/:id', protect, requireAdmin, updateReward);
router.delete('/:id', protect, requireAdmin, deleteReward);

module.exports = router;
