const prisma = require('../utils/prisma');
const { AppError } = require('../utils/errors');
const { TIER_ORDER } = require('../utils/tier');

const VALID_REWARD_TYPES = ['PULSA', 'DATA', 'VOUCHER', 'EWALLET'];

function validateRewardInput(body, isUpdate = false) {
  const data = {};

  if (!isUpdate || body.title !== undefined) {
    if (!body.title || typeof body.title !== 'string' || body.title.trim().length < 2) {
      throw new AppError('Title must be at least 2 characters', 400, 'VALIDATION_ERROR');
    }
    data.title = body.title.trim();
  }

  if (!isUpdate || body.description !== undefined) {
    if (!body.description || typeof body.description !== 'string' || body.description.trim().length < 4) {
      throw new AppError('Description must be at least 4 characters', 400, 'VALIDATION_ERROR');
    }
    data.description = body.description.trim();
  }

  if (!isUpdate || body.pointsCost !== undefined) {
    const cost = Number(body.pointsCost);
    if (!Number.isInteger(cost) || cost <= 0) {
      throw new AppError('Points cost must be a positive integer', 400, 'VALIDATION_ERROR');
    }
    data.pointsCost = cost;
  }

  if (!isUpdate || body.type !== undefined) {
    const type = String(body.type || '').toUpperCase();
    if (!VALID_REWARD_TYPES.includes(type)) {
      throw new AppError(`Type must be one of: ${VALID_REWARD_TYPES.join(', ')}`, 400, 'VALIDATION_ERROR');
    }
    data.type = type;
  }

  if (!isUpdate || body.stock !== undefined) {
    const stock = Number(body.stock ?? 0);
    if (!Number.isInteger(stock) || stock < 0) {
      throw new AppError('Stock must be a non-negative integer', 400, 'VALIDATION_ERROR');
    }
    data.stock = stock;
  }

  if (body.provider !== undefined) {
    data.provider = body.provider ? String(body.provider).trim() : null;
  }

  if (body.minTier !== undefined) {
    const minTier = String(body.minTier).toUpperCase();
    if (!TIER_ORDER.includes(minTier)) {
      throw new AppError(`minTier must be one of: ${TIER_ORDER.join(', ')}`, 400, 'VALIDATION_ERROR');
    }
    data.minTier = minTier;
  }

  if (body.valueIdr !== undefined) {
    const val = Number(body.valueIdr);
    if (!Number.isInteger(val) || val < 0) {
      throw new AppError('valueIdr must be a non-negative integer', 400, 'VALIDATION_ERROR');
    }
    data.valueIdr = val;
  }

  if (body.isActive !== undefined) {
    data.isActive = Boolean(body.isActive);
  }

  if (body.featured !== undefined) {
    data.featured = Boolean(body.featured);
  }

  return data;
}

const getAllRewards = async (req, res, next) => {
  try {
    const { type, search, includeInactive, featured } = req.query;
    const isAdmin = req.user?.role === 'ADMIN';

    const where = {};
    if (!isAdmin || includeInactive !== 'true') {
      where.isActive = true;
    }

    if (type && VALID_REWARD_TYPES.includes(String(type).toUpperCase())) {
      where.type = String(type).toUpperCase();
    }

    if (featured === 'true') {
      where.featured = true;
    }

    if (search && String(search).trim()) {
      const q = String(search).trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { provider: { contains: q, mode: 'insensitive' } },
      ];
    }

    const rewards = await prisma.reward.findMany({
      where,
      include: {
        _count: { select: { transactions: true } },
      },
      orderBy: [{ featured: 'desc' }, { pointsCost: 'asc' }],
    });

    res.json(
      rewards.map((r) => ({
        ...r,
        redemptionCount: r._count.transactions,
        _count: undefined,
      }))
    );
  } catch (error) {
    next(error);
  }
};

const getRewardById = async (req, res, next) => {
  try {
    const reward = await prisma.reward.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { transactions: true } } },
    });

    if (!reward) {
      throw new AppError('Reward not found', 404, 'NOT_FOUND');
    }

    res.json({
      ...reward,
      redemptionCount: reward._count.transactions,
      _count: undefined,
    });
  } catch (error) {
    next(error);
  }
};

const createReward = async (req, res, next) => {
  try {
    const data = validateRewardInput(req.body || {}, false);
    const reward = await prisma.reward.create({ data });
    res.status(201).json({ ...reward, redemptionCount: 0 });
  } catch (error) {
    next(error);
  }
};

const updateReward = async (req, res, next) => {
  try {
    const { id } = req.params;
    const data = validateRewardInput(req.body || {}, true);
    if (Object.keys(data).length === 0) {
      throw new AppError('No valid fields provided for update', 400, 'VALIDATION_ERROR');
    }

    const reward = await prisma.reward.update({
      where: { id },
      data,
      include: { _count: { select: { transactions: true } } },
    });

    res.json({
      ...reward,
      redemptionCount: reward._count.transactions,
      _count: undefined,
    });
  } catch (error) {
    next(error);
  }
};

const deleteReward = async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.reward.delete({ where: { id } });
    res.json({ message: 'Reward deleted successfully', id });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllRewards, getRewardById, createReward, updateReward, deleteReward };
