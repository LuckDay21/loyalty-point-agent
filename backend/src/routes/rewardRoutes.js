const express = require('express');
const { getAllRewards, createReward, updateReward, deleteReward } = require('../controllers/rewardController');

const router = express.Router();

router.get('/', getAllRewards);
router.post('/', createReward);
router.put('/:id', updateReward);
router.delete('/:id', deleteReward);

module.exports = router;
