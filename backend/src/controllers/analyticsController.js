const prisma = require('../utils/prisma');
const { TIER_ORDER } = require('../utils/tier');

const getDashboardAnalytics = async (req, res, next) => {
  try {
    const daysWindow = Math.min(Math.max(parseInt(req.query.days, 10) || 14, 7), 90);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (daysWindow - 1));
    startDate.setHours(0, 0, 0, 0);

    const [
      totalCustomers,
      activeRewards,
      lowStockRewards,
      earnAgg,
      spendAgg,
      tierGroups,
      windowTransactions,
      allSpendWithRewards,
      topRewardsRaw,
      recentTransactions,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.reward.count({ where: { isActive: true } }),
      prisma.reward.count({ where: { isActive: true, stock: { lte: 5 } } }),
      prisma.transaction.aggregate({
        where: { type: 'EARN', status: 'COMPLETED' },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.transaction.aggregate({
        where: { type: 'SPEND', status: 'COMPLETED' },
        _sum: { amount: true },
        _count: true,
      }),
      prisma.user.groupBy({
        by: ['tier'],
        where: { role: 'CUSTOMER' },
        _count: { _all: true },
      }),
      prisma.transaction.findMany({
        where: { createdAt: { gte: startDate }, status: 'COMPLETED' },
        select: { type: true, amount: true, createdAt: true },
      }),
      prisma.transaction.findMany({
        where: { type: 'SPEND', status: 'COMPLETED', rewardId: { not: null } },
        select: {
          amount: true,
          reward: { select: { type: true, valueIdr: true } },
        },
      }),
      prisma.reward.findMany({
        include: { _count: { select: { transactions: true } } },
        orderBy: { transactions: { _count: 'desc' } },
        take: 5,
      }),
      prisma.transaction.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, tier: true } },
          reward: { select: { id: true, title: true, type: true, provider: true } },
        },
      }),
    ]);

    const pointsIssued = earnAgg._sum.amount || 0;
    const pointsRedeemed = Math.abs(spendAgg._sum.amount || 0);
    const totalRedemptions = spendAgg._count || 0;
    const redemptionRate = pointsIssued > 0 ? Math.round((pointsRedeemed / pointsIssued) * 1000) / 10 : 0;

    // Build daily time series
    const dayBuckets = new Map();
    for (let i = 0; i < daysWindow; i += 1) {
      const d = new Date(startDate);
      d.setDate(startDate.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      dayBuckets.set(key, { date: key, label, earned: 0, spent: 0, redemptions: 0 });
    }

    for (const tx of windowTransactions) {
      const key = tx.createdAt.toISOString().slice(0, 10);
      const bucket = dayBuckets.get(key);
      if (!bucket) continue;
      if (tx.type === 'EARN') {
        bucket.earned += tx.amount;
      } else {
        bucket.spent += Math.abs(tx.amount);
        bucket.redemptions += 1;
      }
    }

    // Category breakdown & estimated value redeemed
    const categoryTotals = {
      PULSA: { type: 'PULSA', redemptions: 0, pointsSpent: 0, valueIdr: 0 },
      DATA: { type: 'DATA', redemptions: 0, pointsSpent: 0, valueIdr: 0 },
      VOUCHER: { type: 'VOUCHER', redemptions: 0, pointsSpent: 0, valueIdr: 0 },
      EWALLET: { type: 'EWALLET', redemptions: 0, pointsSpent: 0, valueIdr: 0 },
    };

    let estimatedValueIdr = 0;
    for (const item of allSpendWithRewards) {
      if (!item.reward) continue;
      const cat = categoryTotals[item.reward.type];
      if (cat) {
        cat.redemptions += 1;
        cat.pointsSpent += Math.abs(item.amount);
        cat.valueIdr += item.reward.valueIdr || 0;
      }
      estimatedValueIdr += item.reward.valueIdr || 0;
    }

    // Tier distribution ordered Bronze -> Platinum
    const tierMap = new Map(tierGroups.map((g) => [g.tier, g._count._all]));
    const tierDistribution = TIER_ORDER.map((tier) => ({
      tier,
      count: tierMap.get(tier) || 0,
    }));

    res.json({
      kpis: {
        totalUsers: totalCustomers,
        activeRewards,
        lowStockRewards,
        pointsIssued,
        pointsRedeemed,
        totalRedemptions,
        estimatedValueIdr,
        redemptionRate,
      },
      dailyTrends: Array.from(dayBuckets.values()),
      categoryBreakdown: Object.values(categoryTotals),
      tierDistribution,
      topRewards: topRewardsRaw.map((r) => ({
        id: r.id,
        title: r.title,
        type: r.type,
        provider: r.provider,
        pointsCost: r.pointsCost,
        stock: r.stock,
        minTier: r.minTier,
        redemptions: r._count.transactions,
      })),
      recentTransactions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardAnalytics };
