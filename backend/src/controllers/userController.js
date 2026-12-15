const prisma = require('../utils/prisma');
const { AppError } = require('../utils/errors');
const { calculateTier, getTierProgress, TIER_CONFIG, TIER_ORDER } = require('../utils/tier');
const { USER_PUBLIC_SELECT } = require('../middlewares/authMiddleware');

const getUsers = async (req, res, next) => {
  try {
    const { search, role, tier } = req.query;
    const where = {};

    if (role && ['ADMIN', 'CUSTOMER'].includes(String(role).toUpperCase())) {
      where.role = String(role).toUpperCase();
    }

    if (tier && TIER_ORDER.includes(String(tier).toUpperCase())) {
      where.tier = String(tier).toUpperCase();
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const users = await prisma.user.findMany({
      where,
      select: {
        ...USER_PUBLIC_SELECT,
        _count: { select: { transactions: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    res.json(
      users.map((u) => ({
        ...u,
        transactionCount: u._count.transactions,
        tierProgress: getTierProgress(u.lifetimePoints),
        _count: undefined,
      }))
    );
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        ...USER_PUBLIC_SELECT,
        transactions: {
          take: 20,
          orderBy: { createdAt: 'desc' },
          include: {
            reward: { select: { id: true, title: true, type: true, provider: true } },
          },
        },
      },
    });

    if (!user) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    res.json({
      ...user,
      tierProgress: getTierProgress(user.lifetimePoints),
    });
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, phone, isActive } = req.body || {};

    if (id === req.user.id && isActive === false) {
      throw new AppError('You cannot deactivate your own admin account', 400, 'SELF_DEACTIVATE');
    }

    const data = {};
    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        throw new AppError('Name must be at least 2 characters', 400, 'VALIDATION_ERROR');
      }
      data.name = name.trim();
    }
    if (phone !== undefined) {
      data.phone = phone ? String(phone).trim() : null;
    }
    if (isActive !== undefined) {
      data.isActive = Boolean(isActive);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: USER_PUBLIC_SELECT,
    });

    res.json({
      ...updated,
      tierProgress: getTierProgress(updated.lifetimePoints),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin awards (positive amount) or adjusts/deducts (negative amount) user points atomically.
 * Positive awards also increment lifetimePoints and automatically upgrade member tier.
 */
const adjustUserPoints = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { amount, note, applyMultiplier = false } = req.body || {};

    const rawAmount = Number(amount);
    if (!Number.isInteger(rawAmount) || rawAmount === 0) {
      throw new AppError('Amount must be a non-zero integer', 400, 'VALIDATION_ERROR');
    }

    const result = await prisma.$transaction(async (tx) => {
      const targetUser = await tx.user.findUnique({ where: { id } });
      if (!targetUser) {
        throw new AppError('User not found', 404, 'NOT_FOUND');
      }

      const multiplier = applyMultiplier && rawAmount > 0 ? TIER_CONFIG[targetUser.tier].multiplier : 1.0;
      const finalAmount = rawAmount > 0 ? Math.round(rawAmount * multiplier) : rawAmount;
      const nextPoints = targetUser.points + finalAmount;

      if (nextPoints < 0) {
        throw new AppError(
          `Adjustment would result in negative balance (current: ${targetUser.points} pts)`,
          400,
          'INSUFFICIENT_POINTS'
        );
      }

      const nextLifetime = finalAmount > 0 ? targetUser.lifetimePoints + finalAmount : targetUser.lifetimePoints;
      const nextTier = calculateTier(nextLifetime);

      const updatedUser = await tx.user.update({
        where: { id },
        data: {
          points: nextPoints,
          lifetimePoints: nextLifetime,
          tier: nextTier,
        },
        select: USER_PUBLIC_SELECT,
      });

      const txNote =
        (note && String(note).trim()) ||
        (finalAmount > 0
          ? applyMultiplier && multiplier > 1
            ? `Admin point award (${rawAmount} × ${multiplier}x ${targetUser.tier} bonus)`
            : 'Admin point award'
          : 'Admin point adjustment');

      const transaction = await tx.transaction.create({
        data: {
          userId: id,
          type: finalAmount > 0 ? 'EARN' : 'SPEND',
          amount: finalAmount,
          balanceAfter: nextPoints,
          status: 'COMPLETED',
          note: txNote,
        },
      });

      return {
        user: {
          ...updatedUser,
          tierProgress: getTierProgress(updatedUser.lifetimePoints),
        },
        transaction,
        tierUpgraded: nextTier !== targetUser.tier,
      };
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

module.exports = { getUsers, getUserById, updateUser, adjustUserPoints };
