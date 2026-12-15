const { AppError } = require('../utils/errors');

const notFoundHandler = (req, res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, 'NOT_FOUND'));
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Internal server error';

  // Map common Prisma errors to clean HTTP responses
  if (err.code === 'P2002') {
    statusCode = 409;
    code = 'CONFLICT';
    const fields = err.meta?.target ? ` (${err.meta.target})` : '';
    message = `Duplicate value violates unique constraint${fields}`;
  } else if (err.code === 'P2025') {
    statusCode = 404;
    code = 'NOT_FOUND';
    message = 'Requested resource was not found';
  } else if (err.code === 'P2003') {
    statusCode = 400;
    code = 'INVALID_REFERENCE';
    message = 'Invalid reference to a related record';
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err);
  }

  const payload = {
    message,
    code,
    ...(err.details ? { details: err.details } : {}),
  };

  res.status(statusCode).json(payload);
};

module.exports = { notFoundHandler, errorHandler };
