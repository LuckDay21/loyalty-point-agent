const crypto = require('crypto');

const TIER_ORDER = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];

const TIER_CONFIG = {
  BRONZE: {
    name: 'BRONZE',
    label: 'Bronze',
    minLifetimePoints: 0,
    nextTier: 'SILVER',
    nextThreshold: 2500,
    multiplier: 1.0,
    perks: ['Standard reward catalog access', '1.0x point earning rate'],
  },
  SILVER: {
    name: 'SILVER',
    label: 'Silver',
    minLifetimePoints: 2500,
    nextTier: 'GOLD',
    nextThreshold: 10000,
    multiplier: 1.15,
    perks: ['1.15x bonus point rate', 'Access to Silver-tier vouchers', 'Priority redemption processing'],
  },
  GOLD: {
    name: 'GOLD',
    label: 'Gold',
    minLifetimePoints: 10000,
    nextTier: 'PLATINUM',
    nextThreshold: 25000,
    multiplier: 1.3,
    perks: ['1.3x bonus point rate', 'Access to Gold exclusive rewards', 'Dedicated support channel'],
  },
  PLATINUM: {
    name: 'PLATINUM',
    label: 'Platinum',
    minLifetimePoints: 25000,
    nextTier: null,
    nextThreshold: null,
    multiplier: 1.5,
    perks: ['1.5x maximum point rate', 'Full access to Platinum VIP rewards', 'Zero redemption fees'],
  },
};

function calculateTier(lifetimePoints = 0) {
  if (lifetimePoints >= TIER_CONFIG.PLATINUM.minLifetimePoints) return 'PLATINUM';
  if (lifetimePoints >= TIER_CONFIG.GOLD.minLifetimePoints) return 'GOLD';
  if (lifetimePoints >= TIER_CONFIG.SILVER.minLifetimePoints) return 'SILVER';
  return 'BRONZE';
}

function meetsTierRequirement(userTier = 'BRONZE', requiredTier = 'BRONZE') {
  return TIER_ORDER.indexOf(userTier) >= TIER_ORDER.indexOf(requiredTier);
}

function getTierProgress(lifetimePoints = 0) {
  const current = calculateTier(lifetimePoints);
  const cfg = TIER_CONFIG[current];
  if (!cfg.nextTier) {
    return {
      currentTier: current,
      nextTier: null,
      pointsToNext: 0,
      progressPercent: 100,
      multiplier: cfg.multiplier,
      perks: cfg.perks,
    };
  }
  const span = cfg.nextThreshold - cfg.minLifetimePoints;
  const gained = Math.max(0, lifetimePoints - cfg.minLifetimePoints);
  return {
    currentTier: current,
    nextTier: cfg.nextTier,
    pointsToNext: Math.max(0, cfg.nextThreshold - lifetimePoints),
    progressPercent: Math.min(100, Math.round((gained / span) * 100)),
    multiplier: cfg.multiplier,
    perks: cfg.perks,
  };
}

function generateVoucherCode(rewardType = 'VOUCHER') {
  const prefixMap = {
    PULSA: 'PLS',
    DATA: 'DAT',
    VOUCHER: 'VCH',
    EWALLET: 'EWL',
  };
  const prefix = prefixMap[rewardType] || 'RWD';
  const part1 = crypto.randomBytes(2).toString('hex').toUpperCase();
  const part2 = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `LPA-${prefix}-${part1}-${part2}`;
}

module.exports = {
  TIER_ORDER,
  TIER_CONFIG,
  calculateTier,
  meetsTierRequirement,
  getTierProgress,
  generateVoucherCode,
};
