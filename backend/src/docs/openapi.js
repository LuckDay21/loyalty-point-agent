const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Loyalty Point Agent API',
    version: '2.0.0',
    description:
      'Full-stack loyalty management REST API featuring JWT RBAC authentication, tiered member progression (Bronze → Platinum), atomic point awarding & reward redemptions, voucher code generation, and analytics.',
  },
  servers: [
    { url: 'http://localhost:5001', description: 'Local Development Server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          code: { type: 'string' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@loyalty.com' },
          password: { type: 'string', example: 'admin123' },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['name', 'email', 'password'],
        properties: {
          name: { type: 'string', example: 'Ayu Lestari' },
          email: { type: 'string', format: 'email', example: 'ayu@example.com' },
          password: { type: 'string', minLength: 6, example: 'secret123' },
          phone: { type: 'string', example: '081234567890' },
        },
      },
      RewardInput: {
        type: 'object',
        required: ['title', 'description', 'pointsCost', 'type', 'stock'],
        properties: {
          title: { type: 'string', example: 'GoPay Balance Rp 50.000' },
          description: { type: 'string', example: 'Direct top-up to GoPay wallet.' },
          pointsCost: { type: 'integer', example: 2500 },
          type: { type: 'string', enum: ['PULSA', 'DATA', 'VOUCHER', 'EWALLET'] },
          stock: { type: 'integer', example: 40 },
          provider: { type: 'string', example: 'GoPay' },
          minTier: { type: 'string', enum: ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'], default: 'BRONZE' },
          valueIdr: { type: 'integer', example: 50000 },
          isActive: { type: 'boolean', default: true },
          featured: { type: 'boolean', default: false },
        },
      },
      RedeemRequest: {
        type: 'object',
        required: ['rewardId'],
        properties: {
          rewardId: { type: 'string', format: 'uuid' },
          targetNumber: { type: 'string', example: '081234567890' },
          note: { type: 'string', example: 'Personal top-up' },
        },
      },
      PointAdjustmentRequest: {
        type: 'object',
        required: ['amount'],
        properties: {
          amount: { type: 'integer', example: 1500, description: 'Positive to award, negative to deduct' },
          note: { type: 'string', example: 'Invoice #INV-9921 purchase reward' },
          applyMultiplier: { type: 'boolean', default: false },
        },
      },
    },
  },
  tags: [
    { name: 'System', description: 'Health & status' },
    { name: 'Auth', description: 'Authentication & member profile' },
    { name: 'Rewards', description: 'Reward catalog & admin inventory CRUD' },
    { name: 'Transactions', description: 'Atomic redemptions, ledger history & CSV export' },
    { name: 'Users (Admin)', description: 'Customer directory & point awarding' },
    { name: 'Analytics', description: 'Dashboard KPIs, trends & tier definitions' },
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'API & database health check',
        responses: { 200: { description: 'Service is healthy' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new customer account (includes 250 pts welcome bonus)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } } },
        },
        responses: { 201: { description: 'User created with JWT token' }, 409: { description: 'Email exists' } },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Authenticate admin or customer',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: { 200: { description: 'Authenticated with JWT token' }, 401: { description: 'Invalid credentials' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile, tier progress & summary stats',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Current user profile' } },
      },
    },
    '/api/auth/profile': {
      patch: {
        tags: ['Auth'],
        summary: 'Update authenticated user name/phone',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Updated profile' } },
      },
    },
    '/api/auth/password': {
      patch: {
        tags: ['Auth'],
        summary: 'Change authenticated user password',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Password updated' } },
      },
    },
    '/api/rewards': {
      get: {
        tags: ['Rewards'],
        summary: 'List rewards with optional category/search filters',
        parameters: [
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['PULSA', 'DATA', 'VOUCHER', 'EWALLET'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'includeInactive', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { 200: { description: 'List of rewards' } },
      },
      post: {
        tags: ['Rewards'],
        summary: 'Create a reward (Admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RewardInput' } } },
        },
        responses: { 201: { description: 'Reward created' }, 403: { description: 'Admin required' } },
      },
    },
    '/api/rewards/{id}': {
      get: {
        tags: ['Rewards'],
        summary: 'Get single reward details',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Reward object' }, 404: { description: 'Not found' } },
      },
      put: {
        tags: ['Rewards'],
        summary: 'Update reward (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RewardInput' } } },
        },
        responses: { 200: { description: 'Reward updated' } },
      },
      delete: {
        tags: ['Rewards'],
        summary: 'Delete reward (Admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Reward deleted' } },
      },
    },
    '/api/transactions': {
      get: {
        tags: ['Transactions'],
        summary: 'List transactions (all for Admin, own ledger for Customer)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'type', in: 'query', schema: { type: 'string', enum: ['EARN', 'SPEND'] } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Transaction history' } },
      },
    },
    '/api/transactions/redeem': {
      post: {
        tags: ['Transactions'],
        summary: 'Atomically redeem a reward for points & generate a voucher code',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RedeemRequest' } } },
        },
        responses: {
          201: { description: 'Redemption succeeded with voucher code and updated balance' },
          400: { description: 'Insufficient points or missing target number' },
          403: { description: 'Member tier too low for reward' },
          409: { description: 'Out of stock' },
        },
      },
    },
    '/api/transactions/export': {
      get: {
        tags: ['Transactions'],
        summary: 'Export full transaction ledger as CSV (Admin only)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'CSV file stream' } },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users (Admin)'],
        summary: 'List users with tier progress & search filters',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'List of users' } },
      },
    },
    '/api/users/{id}/points': {
      post: {
        tags: ['Users (Admin)'],
        summary: 'Award or adjust points for a member (auto-upgrades tier on EARN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/PointAdjustmentRequest' } } },
        },
        responses: { 201: { description: 'Points adjusted and ledger entry recorded' } },
      },
    },
    '/api/analytics/dashboard': {
      get: {
        tags: ['Analytics'],
        summary: 'Admin analytics KPIs, 14-day trends, category & tier distributions',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Analytics payload' } },
      },
    },
    '/api/analytics/tiers': {
      get: {
        tags: ['Analytics'],
        summary: 'Public loyalty tier definitions & perks',
        responses: { 200: { description: 'Tier rules list' } },
      },
    },
  },
};

module.exports = openApiSpec;
