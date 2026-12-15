const prisma = require('../utils/prisma');
const { generateToken, hashPassword, comparePassword } = require('../utils/auth');
const { getTierProgress, calculateTier } = require('../utils/tier');
const { AppError } = require('../utils/errors');

const WELCOME_BONUS_POINTS = 250;

function formatUserResponse(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    tier: user.tier,
    points: user.points,
    lifetimePoints: user.lifetimePoints,
    isActive: user.isActive,
    createdAt: user.createdAt,
    tierProgress: getTierProgress(user.lifetimePoints),
  };
}

const register = async (req, res, next) => {
  try {
    const { email, password, name, phone } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new AppError('Name must be at least 2 characters', 400, 'VALIDATION_ERROR');
    }
    if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      throw new AppError('Valid email address is required', 400, 'VALIDATION_ERROR');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      throw new AppError('Password must be at least 6 characters', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (userExists) {
      throw new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS');
    }

    const hashedPassword = await hashPassword(password);

    // Always enforce CUSTOMER role on public registration and grant welcome bonus atomically
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: normalizedEmail,
          password: hashedPassword,
          name: name.trim(),
          phone: phone ? String(phone).trim() : null,
          role: 'CUSTOMER',
          tier: calculateTier(WELCOME_BONUS_POINTS),
          points: WELCOME_BONUS_POINTS,
          lifetimePoints: WELCOME_BONUS_POINTS,
        },
      });

      await tx.transaction.create({
        data: {
          userId: created.id,
          type: 'EARN',
          amount: WELCOME_BONUS_POINTS,
          balanceAfter: WELCOME_BONUS_POINTS,
          status: 'COMPLETED',
          note: 'Welcome bonus for joining LoyaltyPoint',
        },
      });

      return created;
    });

    res.status(201).json({
      ...formatUserResponse(user),
      token: generateToken(user.id, user.role),
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      throw new AppError('Email and password are required', 400, 'VALIDATION_ERROR');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new AppError('This account has been deactivated', 403, 'ACCOUNT_DISABLED');
    }

    const isMatch = await comparePassword(String(password), user.password);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    res.json({
      ...formatUserResponse(user),
      token: generateToken(user.id, user.role),
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const [redemptionsCount, earnAgg] = await Promise.all([
      prisma.transaction.count({
        where: { userId: req.user.id, type: 'SPEND', status: 'COMPLETED' },
      }),
      prisma.transaction.aggregate({
        where: { userId: req.user.id, type: 'EARN', status: 'COMPLETED' },
        _sum: { amount: true },
      }),
    ]);

    res.json({
      ...formatUserResponse(req.user),
      stats: {
        totalRedemptions: redemptionsCount,
        totalEarned: earnAgg._sum.amount || 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { name, phone } = req.body || {};
    const updateData = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2) {
        throw new AppError('Name must be at least 2 characters', 400, 'VALIDATION_ERROR');
      }
      updateData.name = name.trim();
    }

    if (phone !== undefined) {
      updateData.phone = phone ? String(phone).trim() : null;
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
    });

    res.json(formatUserResponse(updated));
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body || {};

    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required', 400, 'VALIDATION_ERROR');
    }
    if (String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters', 400, 'VALIDATION_ERROR');
    }

    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    const isMatch = await comparePassword(String(currentPassword), user.password);
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 400, 'INVALID_PASSWORD');
    }

    const hashedPassword = await hashPassword(String(newPassword));
    await prisma.user.update({
      where: { id: req.user.id },
      data: { password: hashedPassword },
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe, updateProfile, changePassword };
