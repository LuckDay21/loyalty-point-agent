const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/utils/prisma');
const { calculateTier, meetsTierRequirement, getTierProgress, generateVoucherCode } = require('../src/utils/tier');

describe('Loyalty Point Agent — Unit & Integration Tests', () => {
  const testEmail = `test.member.${Date.now()}@example.com`;
  let adminToken;
  let customerToken;
  let customerId;
  let createdRewardId;
  let goldRewardId;

  before(async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@loyalty.com', password: 'admin123' });

    assert.equal(loginRes.status, 200, 'Seeded admin should log in');
    adminToken = loginRes.body.token;
  });

  after(async () => {
    // Clean up only records created during this test run
    if (customerId) {
      await prisma.user.deleteMany({ where: { id: customerId } });
    }
    if (createdRewardId) {
      await prisma.reward.deleteMany({ where: { id: createdRewardId } });
    }
    if (goldRewardId) {
      await prisma.reward.deleteMany({ where: { id: goldRewardId } });
    }
    await prisma.$disconnect();
    if (prisma.$pool) await prisma.$pool.end();
  });

  describe('Core domain utilities', () => {
    it('calculates member tiers accurately from lifetime points', () => {
      assert.equal(calculateTier(0), 'BRONZE');
      assert.equal(calculateTier(2499), 'BRONZE');
      assert.equal(calculateTier(2500), 'SILVER');
      assert.equal(calculateTier(10000), 'GOLD');
      assert.equal(calculateTier(25000), 'PLATINUM');
    });

    it('enforces tier hierarchy comparison and computes progress', () => {
      assert.equal(meetsTierRequirement('GOLD', 'SILVER'), true);
      assert.equal(meetsTierRequirement('BRONZE', 'GOLD'), false);

      const progress = getTierProgress(1250);
      assert.equal(progress.currentTier, 'BRONZE');
      assert.equal(progress.nextTier, 'SILVER');
      assert.equal(progress.progressPercent, 50);
    });

    it('generates prefixed voucher codes', () => {
      const code = generateVoucherCode('EWALLET');
      assert.match(code, /^LPA-EWL-[0-9A-F]{4}-[0-9A-F]{6}$/);
    });

    it('configures pg Pool SSL safely for both cloud and localhost URLs', () => {
      const cloudCfg = prisma.buildPoolConfig('postgresql://u:p@aws-0-ap.pooler.supabase.com:5432/postgres?sslmode=require');
      assert.deepEqual(cloudCfg.ssl, { rejectUnauthorized: false });
      assert.equal(cloudCfg.connectionString.includes('sslmode'), false);

      const localCfg = prisma.buildPoolConfig('postgresql://u:p@localhost:5432/db?sslmode=disable');
      assert.equal(localCfg.ssl, false);
    });
  });

  describe('System & OpenAPI endpoints', () => {
    it('GET /api/health returns healthy database connection', async () => {
      const res = await request(app).get('/api/health');
      assert.equal(res.status, 200);
      assert.equal(res.body.status, 'healthy');
      assert.equal(res.body.database, 'connected');
    });

    it('GET /api/openapi.json serves OpenAPI 3.0 spec', async () => {
      const res = await request(app).get('/api/openapi.json');
      assert.equal(res.status, 200);
      assert.equal(res.body.openapi, '3.0.3');
      assert.ok(res.body.paths['/api/transactions/redeem']);
    });
  });

  describe('Authentication & RBAC Security', () => {
    it('POST /api/auth/register enforces CUSTOMER role and awards 250 welcome points', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Test Member',
          email: testEmail,
          password: 'password123',
          phone: '081200009999',
          role: 'ADMIN', // Attempted privilege escalation must be ignored
        });

      assert.equal(res.status, 201);
      assert.equal(res.body.role, 'CUSTOMER');
      assert.equal(res.body.points, 250);
      assert.equal(res.body.tier, 'BRONZE');
      assert.ok(res.body.token);

      customerToken = res.body.token;
      customerId = res.body.id;
    });

    it('blocks customer from admin-only endpoints', async () => {
      const [createRewardRes, usersRes, analyticsRes] = await Promise.all([
        request(app)
          .post('/api/rewards')
          .set('Authorization', `Bearer ${customerToken}`)
          .send({ title: 'Hack', description: 'Unauthorized', pointsCost: 10, type: 'VOUCHER', stock: 1 }),
        request(app).get('/api/users').set('Authorization', `Bearer ${customerToken}`),
        request(app).get('/api/analytics/dashboard').set('Authorization', `Bearer ${customerToken}`),
      ]);

      assert.equal(createRewardRes.status, 403);
      assert.equal(usersRes.status, 403);
      assert.equal(analyticsRes.status, 403);
    });
  });

  describe('Admin inventory, point awarding & atomic redemption flow', () => {
    it('allows admin to create rewards and award points triggering automatic tier upgrade', async () => {
      const rewardRes = await request(app)
        .post('/api/rewards')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Test E-Wallet Rp 20.000',
          description: 'Automated test reward item',
          pointsCost: 1000,
          type: 'EWALLET',
          stock: 2,
          provider: 'GoPay',
          minTier: 'SILVER',
          valueIdr: 20000,
        });

      assert.equal(rewardRes.status, 201);
      createdRewardId = rewardRes.body.id;

      const goldRes = await request(app)
        .post('/api/rewards')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          title: 'Test Gold Exclusive Voucher',
          description: 'Requires GOLD tier',
          pointsCost: 500,
          type: 'VOUCHER',
          stock: 5,
          provider: 'Shopee',
          minTier: 'GOLD',
          valueIdr: 50000,
        });
      assert.equal(goldRes.status, 201);
      goldRewardId = goldRes.body.id;

      // Customer currently BRONZE (250 pts) -> should be blocked from SILVER reward
      const tierBlockedRes = await request(app)
        .post('/api/transactions/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rewardId: createdRewardId });
      assert.equal(tierBlockedRes.status, 403);
      assert.equal(tierBlockedRes.body.code, 'TIER_LOCKED');

      // Admin awards 2500 pts -> lifetimePoints becomes 2750 -> auto-upgrades to SILVER!
      const awardRes = await request(app)
        .post(`/api/users/${customerId}/points`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 2500, note: 'Test purchase milestone' });

      assert.equal(awardRes.status, 201);
      assert.equal(awardRes.body.user.points, 2750);
      assert.equal(awardRes.body.user.tier, 'SILVER');
      assert.equal(awardRes.body.tierUpgraded, true);
    });

    it('redeems reward atomically, generates voucher code, decrements balance & stock', async () => {
      const redeemRes = await request(app)
        .post('/api/transactions/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rewardId: createdRewardId, targetNumber: '081200009999' });

      assert.equal(redeemRes.status, 201);
      assert.equal(redeemRes.body.user.points, 1750);
      assert.equal(redeemRes.body.transaction.amount, -1000);
      assert.equal(redeemRes.body.transaction.balanceAfter, 1750);
      assert.match(redeemRes.body.transaction.voucherCode, /^LPA-EWL-/);

      // Verify stock decremented from 2 to 1
      const rewardCheck = await request(app).get(`/api/rewards/${createdRewardId}`);
      assert.equal(rewardCheck.body.stock, 1);

      // Still blocked from GOLD-tier reward
      const goldBlocked = await request(app)
        .post('/api/transactions/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ rewardId: goldRewardId });
      assert.equal(goldBlocked.status, 403);
    });

    it('returns analytics dashboard payload and exports CSV for admin', async () => {
      const [analyticsRes, csvRes] = await Promise.all([
        request(app).get('/api/analytics/dashboard').set('Authorization', `Bearer ${adminToken}`),
        request(app).get('/api/transactions/export').set('Authorization', `Bearer ${adminToken}`),
      ]);

      assert.equal(analyticsRes.status, 200);
      assert.ok(analyticsRes.body.kpis.totalUsers >= 1);
      assert.equal(analyticsRes.body.dailyTrends.length, 14);
      assert.equal(analyticsRes.body.tierDistribution.length, 4);

      assert.equal(csvRes.status, 200);
      assert.match(csvRes.headers['content-type'], /text\/csv/);
      assert.ok(csvRes.text.includes('Transaction ID,Date,User Name'));
    });
  });
});
