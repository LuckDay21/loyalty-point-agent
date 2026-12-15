import React from 'react';
import { Smartphone, Wifi, Ticket, Wallet, Crown, Shield, Award, Sparkles } from 'lucide-react';

export const TIER_META = {
  BRONZE: {
    label: 'Bronze',
    badgeClass: 'bg-amber-900/30 text-amber-300 border-amber-500/30',
    cardGradient: 'from-amber-900/90 via-stone-900 to-amber-950',
    icon: Shield,
  },
  SILVER: {
    label: 'Silver',
    badgeClass: 'bg-slate-400/15 text-slate-200 border-slate-400/35',
    cardGradient: 'from-slate-600 via-slate-800 to-zinc-900',
    icon: Award,
  },
  GOLD: {
    label: 'Gold',
    badgeClass: 'bg-yellow-500/15 text-yellow-300 border-yellow-400/35',
    cardGradient: 'from-amber-500 via-yellow-600 to-amber-900',
    icon: Crown,
  },
  PLATINUM: {
    label: 'Platinum',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/40',
    cardGradient: 'from-indigo-600 via-purple-700 to-slate-900',
    icon: Sparkles,
  },
};

export const CATEGORY_META = {
  PULSA: {
    label: 'Pulsa',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-400/25',
    icon: Smartphone,
    color: '#38bdf8',
  },
  DATA: {
    label: 'Data Package',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-400/25',
    icon: Wifi,
    color: '#a855f7',
  },
  VOUCHER: {
    label: 'Voucher',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-400/25',
    icon: Ticket,
    color: '#ec4899',
  },
  EWALLET: {
    label: 'E-Wallet',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/25',
    icon: Wallet,
    color: '#10b981',
  },
};

export function TierBadge({ tier = 'BRONZE', size = 'sm' }) {
  const meta = TIER_META[tier] || TIER_META.BRONZE;
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 border rounded-full font-semibold ${meta.badgeClass} ${
        size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs'
      }`}
    >
      <Icon size={size === 'xs' ? 11 : 12} />
      <span>{meta.label}</span>
    </span>
  );
}

export function CategoryBadge({ type = 'VOUCHER' }) {
  const meta = CATEGORY_META[type] || CATEGORY_META.VOUCHER;
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${meta.badgeClass}`}>
      <Icon size={12} />
      <span>{meta.label}</span>
    </span>
  );
}

export function StatusBadge({ status = 'COMPLETED' }) {
  const map = {
    COMPLETED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25',
    PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/25',
    FAILED: 'bg-rose-500/15 text-rose-300 border-rose-500/25',
  };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${map[status] || map.COMPLETED}`}>
      {status}
    </span>
  );
}
