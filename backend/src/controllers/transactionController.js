const prisma = require('../utils/prisma');
const { AppError } = require('../utils/errors');
const { meetsTierRequirement, generateVoucherCode, getTierProgress } = require('../utils/tier');
const { USER_PUBLIC_SELECT } = require('../middlewares/authMiddleware');

const REQUIRES_TARGET_NUMBER = new Set(['PULSA', 'DATA', 'EWALLET']);

const getTransactions = async (req, res, next) => {
  try {
    const { type, status, search, userId, limit } = req.query;
    const isAdmin = req.user.role === 'ADMIN';

    const where = {};
    if (!isAdmin) {
      where.userId = req.user.id;
    } else if (userId) {
      where.userId = String(userId);
    }

    if (type && ['EARN', 'SPEND'].includes(String(type).toUpperCase())) {
      where.type = String(type).toUpperCase();
    }

    if (status && ['COMPLETED', 'PENDING', 'FAILED'].includes(String(status).toUpperCase())) {
      where.status = String(status).toUpperCase();
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { voucherCode: { contains: q, mode: 'insensitive' } },
        { note: { contains: q, mode: 'insensitive' } },
        { targetNumber: { contains: q, mode: 'insensitive' } },
        { reward: { title: { contains: q, mode: 'insensitive' } } },
        ...(isAdmin
          ? [
              { user: { name: { contains: q, mode: 'insensitive' } } },
              { user: { email: { contains: q, mode: 'insensitive' } } },
            ]
          : []),
      ];
    }

    const take = Math.min(Math.max(parseInt(limit, 10) || 100, 1), 500);

    const transactions = await prisma.transaction.findMany({
      where,
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true, tier: true } },
        reward: { select: { id: true, title: true, type: true, provider: true, pointsCost: true, valueIdr: true } },
      },
    });

    res.json(transactions);
  } catch (error) {
    next(error);
  }
};

/**
 * Atomic reward redemption:
 *  - Validates reward active status, tier requirement, stock, targetNumber, and point balance
 *  - Guards against race conditions with conditional stock & balance updates inside $transaction
 *  - Issues unique voucher / fulfillment code and immutable balanceAfter snapshot
 */
const redeemReward = async (req, res, next) => {
  try {
    const { rewardId, targetNumber, note } = req.body || {};

    if (!rewardId || typeof rewardId !== 'string') {
      throw new AppError('rewardId is required', 400, 'VALIDATION_ERROR');
    }

    const result = await prisma.$transaction(async (tx) => {
      const [user, reward] = await Promise.all([
        tx.user.findUnique({ where: { id: req.user.id } }),
        tx.reward.findUnique({ where: { id: rewardId } }),
      ]);

      if (!reward || !reward.isActive) {
        throw new AppError('Reward is unavailable or no longer active', 404, 'REWARD_UNAVAILABLE');
      }

      if (!meetsTierRequirement(user.tier, reward.minTier)) {
        throw new AppError(
          `This reward requires ${reward.minTier} tier or higher (your current tier: ${user.tier})`,
          403,
          'TIER_LOCKED'
        );
      }

      if (reward.stock <= 0) {
        throw new AppError('This reward is currently out of stock', 409, 'OUT_OF_STOCK');
      }

      if (user.points < reward.pointsCost) {
        throw new AppError(
          `Insufficient points. Need ${reward.pointsCost.toLocaleString()} pts, available ${user.points.toLocaleString()} pts`,
          400,
          'INSUFFICIENT_POINTS'
        );
      }

      const resolvedTarget = (targetNumber && String(targetNumber).trim()) || user.phone || null;
      if (REQUIRES_TARGET_NUMBER.has(reward.type) && !resolvedTarget) {
        throw new AppError(
          `Phone or wallet number is required to redeem ${reward.type} rewards`,
          400,
          'TARGET_NUMBER_REQUIRED'
        );
      }

      // Conditional atomic decrements prevent double-spend & overselling under concurrent requests
      const stockUpdated = await tx.reward.updateMany({
        where: { id: reward.id, stock: { gt: 0 }, isActive: true },
        data: { stock: { decrement: 1 } },
      });
      if (stockUpdated.count === 0) {
        throw new AppError('This reward just went out of stock', 409, 'OUT_OF_STOCK');
      }

      const userUpdated = await tx.user.updateMany({
        where: { id: user.id, points: { gte: reward.pointsCost } },
        data: { points: { decrement: reward.pointsCost } },
      });
      if (userUpdated.count === 0) {
        throw new AppError('Insufficient points to complete redemption', 400, 'INSUFFICIENT_POINTS');
      }

      const refreshedUser = await tx.user.findUnique({
        where: { id: user.id },
        select: USER_PUBLIC_SELECT,
      });

      const voucherCode = generateVoucherCode(reward.type);
      const transaction = await tx.transaction.create({
        data: {
          userId: user.id,
          rewardId: reward.id,
          type: 'SPEND',
          amount: -reward.pointsCost,
          balanceAfter: refreshedUser.points,
          status: 'COMPLETED',
          voucherCode,
          targetNumber: resolvedTarget,
          note: (note && String(note).trim()) || `Redeemed ${reward.title}`,
        },
        include: {
          reward: { select: { id: true, title: true, type: true, provider: true, pointsCost: true, valueIdr: true } },
        },
      });

      return {
        transaction,
        user: {
          ...refreshedUser,
          tierProgress: getTierProgress(refreshedUser.lifetimePoints),
        },
      };
    });

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
};

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const exportTransactionsCsv = async (req, res, next) => {
  try {
    const transactions = await prisma.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true, tier: true } },
        reward: { select: { title: true, type: true, provider: true } },
      },
    });

    const headers = [
      'Transaction ID',
      'Date',
      'User Name',
      'User Email',
      'Tier',
      'Type',
      'Reward',
      'Category',
      'Points',
      'Balance After',
      'Voucher Code',
      'Target Number',
      'Status',
      'Note',
    ];

    const rows = transactions.map((t) => [
      t.id,
      t.createdAt.toISOString(),
      t.user?.name || '',
      t.user?.email || '',
      t.user?.tier || '',
      t.type,
      t.reward?.title || '',
      t.reward?.type || '',
      t.amount,
      t.balanceAfter,
      t.voucherCode || '',
      t.targetNumber || '',
      t.status,
      t.note || '',
    ]);

    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="loyalty-transactions.csv"');
    res.send(csv);
  } catch (error) {
    next(error);
  }
};

module.exports = { getTransactions, redeemReward, exportTransactionsCsv };
