const bcrypt = require('bcryptjs');
const prisma = require('../src/utils/prisma');
const { calculateTier, generateVoucherCode } = require('../src/utils/tier');

function daysAgo(days, hoursOffset = 0) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hoursOffset);
  return d;
}

async function main() {
  console.log('Seeding Loyalty Point Agent database...');

  const adminPassword = await bcrypt.hash('admin123', 10);
  const customerPassword = await bcrypt.hash('customer123', 10);

  // 1. Seed Users (idempotent via email upsert)
  const admin = await prisma.user.upsert({
    where: { email: 'admin@loyalty.com' },
    update: { name: 'System Admin', role: 'ADMIN', isActive: true },
    create: {
      email: 'admin@loyalty.com',
      name: 'System Admin',
      phone: '081100001000',
      password: adminPassword,
      role: 'ADMIN',
      tier: 'PLATINUM',
      points: 0,
      lifetimePoints: 0,
    },
  });

  const customerSeeds = [
    {
      email: 'customer@loyalty.com',
      name: 'Raka Pratama',
      phone: '081234567890',
      points: 8450,
      lifetimePoints: 14200,
    },
    {
      email: 'nadia.putri@example.com',
      name: 'Nadia Putri',
      phone: '081398765432',
      points: 18900,
      lifetimePoints: 29400,
    },
    {
      email: 'dimas.wijaya@example.com',
      name: 'Dimas Wijaya',
      phone: '085712349876',
      points: 4200,
      lifetimePoints: 6100,
    },
    {
      email: 'siti.rahma@example.com',
      name: 'Siti Rahmawati',
      phone: '081922334455',
      points: 1150,
      lifetimePoints: 1850,
    },
    {
      email: 'budi.santoso@example.com',
      name: 'Budi Santoso',
      phone: '082155667788',
      points: 9800,
      lifetimePoints: 12300,
    },
    {
      email: 'clara.tan@example.com',
      name: 'Clara Tan',
      phone: '081788990011',
      points: 2650,
      lifetimePoints: 3900,
    },
  ];

  const users = [];
  for (const c of customerSeeds) {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        email: c.email,
        name: c.name,
        phone: c.phone,
        password: customerPassword,
        role: 'CUSTOMER',
        tier: calculateTier(c.lifetimePoints),
        points: c.points,
        lifetimePoints: c.lifetimePoints,
        isActive: true,
      },
    });
    users.push(user);
  }

  // 2. Seed Rewards (idempotent by title check)
  const rewardSeeds = [
    {
      title: 'Telkomsel Pulsa Rp 25.000',
      description: 'Instant prepaid mobile credit top-up for all Telkomsel numbers (Simpati, AS, Loop).',
      pointsCost: 1250,
      type: 'PULSA',
      stock: 48,
      provider: 'Telkomsel',
      minTier: 'BRONZE',
      valueIdr: 25000,
      featured: true,
    },
    {
      title: 'XL / Axis Pulsa Rp 50.000',
      description: 'Direct mobile credit transfer with automatic active period extension.',
      pointsCost: 2400,
      type: 'PULSA',
      stock: 30,
      provider: 'XL Axiata',
      minTier: 'BRONZE',
      valueIdr: 50000,
      featured: false,
    },
    {
      title: 'Indosat Freedom 10GB (30 Days)',
      description: 'High-speed 4G/5G main data quota valid nationwide for 30 full days.',
      pointsCost: 1800,
      type: 'DATA',
      stock: 35,
      provider: 'Indosat Ooredoo',
      minTier: 'BRONZE',
      valueIdr: 38000,
      featured: true,
    },
    {
      title: 'Telkomsel ComboMAX 25GB',
      description: '25GB all-network high-speed data package plus 60 minutes domestic voice call.',
      pointsCost: 3400,
      type: 'DATA',
      stock: 19,
      provider: 'Telkomsel',
      minTier: 'SILVER',
      valueIdr: 75000,
      featured: false,
    },
    {
      title: 'GoPay Balance Rp 50.000',
      description: 'Direct top-up to your verified GoPay wallet for transport, food, and QRIS payments.',
      pointsCost: 2500,
      type: 'EWALLET',
      stock: 40,
      provider: 'GoPay',
      minTier: 'BRONZE',
      valueIdr: 50000,
      featured: true,
    },
    {
      title: 'OVO Cash Rp 100.000',
      description: 'Instant OVO Cash balance credited directly to your registered phone number.',
      pointsCost: 4800,
      type: 'EWALLET',
      stock: 15,
      provider: 'OVO',
      minTier: 'SILVER',
      valueIdr: 100000,
      featured: true,
    },
    {
      title: 'DANA Top-Up Rp 25.000',
      description: 'Fast digital wallet credit for bills, transfers, and everyday merchant payments.',
      pointsCost: 1300,
      type: 'EWALLET',
      stock: 60,
      provider: 'DANA',
      minTier: 'BRONZE',
      valueIdr: 25000,
      featured: false,
    },
    {
      title: 'Starbucks E-Voucher Rp 50.000',
      description: 'Redeemable at all Starbucks Indonesia outlets for handcrafted beverages & food.',
      pointsCost: 2200,
      type: 'VOUCHER',
      stock: 25,
      provider: 'Starbucks',
      minTier: 'BRONZE',
      valueIdr: 50000,
      featured: true,
    },
    {
      title: 'Tokopedia Gift Card Rp 100.000',
      description: 'Apply voucher code at checkout for instant discount on millions of marketplace items.',
      pointsCost: 4600,
      type: 'VOUCHER',
      stock: 12,
      provider: 'Tokopedia',
      minTier: 'SILVER',
      valueIdr: 100000,
      featured: false,
    },
    {
      title: 'GrabFood Dining Voucher Rp 75.000',
      description: 'Enjoy Rp 75.000 off your favorite restaurant deliveries with zero minimum order.',
      pointsCost: 3500,
      type: 'VOUCHER',
      stock: 4, // Low stock to highlight admin alert
      provider: 'Grab',
      minTier: 'BRONZE',
      valueIdr: 75000,
      featured: false,
    },
    {
      title: 'Shopee Gold Exclusive Voucher Rp 250.000',
      description: 'Exclusive Gold & Platinum member shopping voucher with stackable cashback.',
      pointsCost: 10500,
      type: 'VOUCHER',
      stock: 8,
      provider: 'Shopee',
      minTier: 'GOLD',
      valueIdr: 250000,
      featured: true,
    },
    {
      title: 'Apple Gift Card Rp 500.000 (VIP)',
      description: 'Platinum VIP exclusive digital gift card for App Store, Apple Music, and iCloud+.',
      pointsCost: 20000,
      type: 'VOUCHER',
      stock: 3,
      provider: 'Apple',
      minTier: 'PLATINUM',
      valueIdr: 500000,
      featured: true,
    },
  ];

  const existingRewards = await prisma.reward.findMany();
  const rewardMap = new Map(existingRewards.map((r) => [r.title, r]));
  const rewards = [];

  for (const r of rewardSeeds) {
    if (rewardMap.has(r.title)) {
      rewards.push(rewardMap.get(r.title));
    } else {
      const created = await prisma.reward.create({ data: r });
      rewards.push(created);
    }
  }

  // 3. Seed historical transactions only if none exist yet
  const txCount = await prisma.transaction.count();
  if (txCount === 0 && users.length >= 6 && rewards.length >= 10) {
    const txData = [
      // Spread across last 13 days for rich time-series analytics
      { userIdx: 0, type: 'EARN', amount: 3500, balanceAfter: 6500, days: 13, note: 'Monthly retail purchase bonus' },
      { userIdx: 1, type: 'EARN', amount: 6000, balanceAfter: 18000, days: 12, note: 'Platinum partner merchant spend' },
      { userIdx: 2, type: 'EARN', amount: 2200, balanceAfter: 5400, days: 11, note: 'Invoice #INV-2041 loyalty points' },
      { userIdx: 0, type: 'SPEND', rewardIdx: 4, amount: -2500, balanceAfter: 4000, days: 10, targetNumber: '081234567890' },
      { userIdx: 3, type: 'EARN', amount: 1850, balanceAfter: 1850, days: 10, note: 'Welcome campaign bonus' },
      { userIdx: 4, type: 'EARN', amount: 4500, balanceAfter: 12000, days: 9, note: 'Corporate order cashback' },
      { userIdx: 1, type: 'SPEND', rewardIdx: 10, amount: -10500, balanceAfter: 7500, days: 8, note: 'Gold+ exclusive voucher claim' },
      { userIdx: 2, type: 'SPEND', rewardIdx: 0, amount: -1250, balanceAfter: 4150, days: 8, targetNumber: '085712349876' },
      { userIdx: 5, type: 'EARN', amount: 3900, balanceAfter: 3900, days: 7, note: 'Weekend double-point promo' },
      { userIdx: 0, type: 'EARN', amount: 4800, balanceAfter: 8800, days: 6, note: 'Electronics purchase points' },
      { userIdx: 4, type: 'SPEND', rewardIdx: 7, amount: -2200, balanceAfter: 9800, days: 6, note: 'Coffee reward redemption' },
      { userIdx: 1, type: 'EARN', amount: 11400, balanceAfter: 18900, days: 5, note: 'Annual VIP tier retention bonus' },
      { userIdx: 5, type: 'SPEND', rewardIdx: 0, amount: -1250, balanceAfter: 2650, days: 5, targetNumber: '081788990011' },
      { userIdx: 0, type: 'SPEND', rewardIdx: 2, amount: -1800, balanceAfter: 7000, days: 4, targetNumber: '081234567890' },
      { userIdx: 3, type: 'EARN', amount: 600, balanceAfter: 2450, days: 3, note: 'Referral reward bonus' },
      { userIdx: 3, type: 'SPEND', rewardIdx: 6, amount: -1300, balanceAfter: 1150, days: 3, targetNumber: '081922334455' },
      { userIdx: 0, type: 'EARN', amount: 3650, balanceAfter: 10650, days: 2, note: 'Merchant partner checkout' },
      { userIdx: 2, type: 'EARN', amount: 1850, balanceAfter: 6000, days: 2, note: 'QRIS loyalty bonus' },
      { userIdx: 2, type: 'SPEND', rewardIdx: 2, amount: -1800, balanceAfter: 4200, days: 1, targetNumber: '085712349876' },
      { userIdx: 0, type: 'SPEND', rewardIdx: 7, amount: -2200, balanceAfter: 8450, days: 0, hours: 3, note: 'Starbucks treat' },
    ];

    for (const item of txData) {
      const user = users[item.userIdx];
      const reward = item.rewardIdx !== undefined ? rewards[item.rewardIdx] : null;
      await prisma.transaction.create({
        data: {
          userId: user.id,
          rewardId: reward ? reward.id : null,
          type: item.type,
          amount: item.amount,
          balanceAfter: item.balanceAfter,
          status: 'COMPLETED',
          voucherCode: item.type === 'SPEND' && reward ? generateVoucherCode(reward.type) : null,
          targetNumber: item.targetNumber || null,
          note: item.note || (reward ? `Redeemed ${reward.title}` : null),
          createdAt: daysAgo(item.days, item.hours || 0),
        },
      });
    }
    console.log(`Seeded ${txData.length} historical transactions.`);
  }

  console.log('Seed complete!');
  console.log(`  Admin:    ${admin.email} / admin123`);
  console.log(`  Customer: customer@loyalty.com / customer123`);
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    if (prisma.$pool) await prisma.$pool.end();
  });
