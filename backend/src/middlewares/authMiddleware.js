const prisma = require('../utils/prisma');
const { verifyToken } = require('../utils/auth');
const { AppError } = require('../utils/errors');

const USER_PUBLIC_SELECT = {
  id: true,
  email: true,
  name: true,
  phone: true,
  role: true,
  tier: true,
  points: true,
  lifetimePoints: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication token missing', 401, 'UNAUTHORIZED'));
    }

    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: USER_PUBLIC_SELECT,
    });

    if (!user) {
      return next(new AppError('Account no longer exists', 401, 'UNAUTHORIZED'));
    }

    if (!user.isActive) {
      return next(new AppError('Account is deactivated. Contact administrator.', 403, 'ACCOUNT_DISABLED'));
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired authentication token', 401, 'INVALID_TOKEN'));
    }
    return next(error);
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return next();
    const token = authHeader.slice(7).trim();
    if (!token) return next();
    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: USER_PUBLIC_SELECT,
    });
    if (user && user.isActive) {
      req.user = user;
    }
    return next();
  } catch {
    return next();
  }
};

const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Authentication required', 401, 'UNAUTHORIZED'));
  }
  if (req.user.role !== 'ADMIN') {
    return next(new AppError('Admin privileges required', 403, 'FORBIDDEN'));
  }
  return next();
};

module.exports = { protect, optionalAuth, requireAdmin, USER_PUBLIC_SELECT };
