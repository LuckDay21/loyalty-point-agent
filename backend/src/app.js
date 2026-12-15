const express = require('express');
const path = require('path');
const cors = require('cors');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const swaggerUi = require('swagger-ui-express');
const dotenv = require('dotenv');

dotenv.config();

const prisma = require('./utils/prisma');
const openApiSpec = require('./docs/openapi');
const { notFoundHandler, errorHandler } = require('./middlewares/errorMiddleware');

const app = express();

// Trust Vercel / reverse-proxy headers for accurate client IPs in rate-limit
app.set('trust proxy', 1);

// Security headers (CSP disabled for Swagger UI compatibility)
app.use(helmet({ contentSecurityPolicy: false }));

const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim())
  : true;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

// Rate limit auth endpoints in non-test environments
if (process.env.NODE_ENV !== 'test') {
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many authentication attempts, please try again later', code: 'RATE_LIMITED' },
  });
  app.use('/api/auth', authLimiter);
}

// Favicon & brand logo for Swagger UI and Vercel project icon
app.get('/favicon.ico', (req, res) => {
  res.sendFile(path.join(__dirname, 'docs', 'favicon.ico'));
});
app.get('/logo.svg', (req, res) => {
  res.sendFile(path.join(__dirname, 'docs', 'logo.svg'));
});

// OpenAPI / Swagger UI docs (works both locally and on Vercel serverless)
app.get('/api/openapi.json', (req, res) => {
  const host = req.get('host');
  const proto = req.get('x-forwarded-proto') || req.protocol;
  res.json({
    ...openApiSpec,
    servers: [
      ...(host ? [{ url: `${proto}://${host}`, description: 'Current Server' }] : []),
      ...openApiSpec.servers,
    ],
  });
});

if (process.env.VERCEL) {
  app.get(['/api/docs', '/api/docs/'], (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>LoyaltyPoint API Docs</title>
  <link rel="icon" type="image/svg+xml" href="/logo.svg" />
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css" />
</head>
<body style="margin:0">
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-standalone-preset.js"></script>
  <script>
    window.onload = function() {
      SwaggerUIBundle({
        url: '/api/openapi.json',
        dom_id: '#swagger-ui',
        presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
        layout: 'BaseLayout'
      });
    };
  </script>
</body>
</html>`);
  });
} else {
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'LoyaltyPoint API Docs' }));
}

// Health check
app.get('/', (req, res) => {
  res.json({
    name: 'Loyalty Point Agent API',
    version: '2.0.0',
    status: 'ok',
    docs: '/api/docs',
  });
});

app.get('/api/health', async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    next(error);
  }
});

// Core API routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/rewards', require('./routes/rewardRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

// 404 & centralized error handlers
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
