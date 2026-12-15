const express = require('express');
const { getUsers, getUserById, updateUser, adjustUserPoints } = require('../controllers/userController');
const { protect, requireAdmin } = require('../middlewares/authMiddleware');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/', getUsers);
router.get('/:id', getUserById);
router.patch('/:id', updateUser);
router.post('/:id/points', adjustUserPoints);

module.exports = router;
