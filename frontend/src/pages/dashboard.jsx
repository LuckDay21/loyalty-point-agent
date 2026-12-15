import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  TrendingUp,
  Wallet,
  ArrowUpRight,
  RefreshCw,
  Download,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts';
import AdminLayout from '@/components/AdminLayout';
import GlassCard from '@/components/GlassCard';
import { TierBadge, CategoryBadge, CATEGORY_META } from '@/components/Badges';
import api, { formatNumber, formatIdr, formatDateTime, getErrorMessage } from '@/utils/api';
import { useToastStore } from '@/data/store';

const TIER_COLORS = {
  BRONZE: '#d97706',
  SILVER: '#94a3b8',
  GOLD: '#eab308',
  PLATINUM: '#818cf8',
};

export default function DashboardPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const loadAnalytics = useCallback(async (showToast = false) => {
    setLoading(true);
    try {
      const res = await api.get('/analytics/dashboard?days=14');
      setData(res.data);
      if (showToast) {
        addToast({ type: 'success', title: 'Dashboard refreshed', message: 'Latest live metrics loaded from PostgreSQL.' });
      }
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load analytics', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAnalytics(false);
  }, [loadAnalytics]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get('/transactions/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `loyalty-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      addToast({ type: 'success', title: 'CSV Exported', message: 'Transaction ledger downloaded.' });
    } catch (error) {
      addToast({ type: 'error', title: 'Export failed', message: getErrorMessage(error) });
    } finally {
      setExporting(false);
    }
  };

  const kpis = data?.kpis;

  const statCards = [
    {
      title: 'Total Customers',
      value: kpis ? formatNumber(kpis.totalUsers) : '—',
      sub: kpis ? `${kpis.activeRewards} active rewards` : 'Loading...',
      icon: Users,
      iconBg: 'bg-sky-500/15 text-sky-400',
    },
    {
      title: 'Points Issued',
      value: kpis ? `${formatNumber(kpis.pointsIssued)} pts` : '—',
      sub: kpis ? `${formatNumber(kpis.pointsRedeemed)} pts redeemed` : 'Loading...',
      icon: ArrowUpRight,
      iconBg: 'bg-emerald-500/15 text-emerald-400',
    },
    {
      title: 'Total Redemptions',
      value: kpis ? formatNumber(kpis.totalRedemptions) : '—',
      sub: kpis ? `${kpis.redemptionRate}% redemption rate` : 'Loading...',
      icon: TrendingUp,
      iconBg: 'bg-purple-500/15 text-purple-400',
    },
    {
      title: 'Est. Value Redeemed',
      value: kpis ? formatIdr(kpis.estimatedValueIdr) : '—',
      sub: kpis ? `${kpis.lowStockRewards} low-stock item(s)` : 'Loading...',
      icon: Wallet,
      iconBg: 'bg-amber-500/15 text-amber-400',
    },
  ];

  return (
    <AdminLayout
      title="Dashboard Overview"
      subtitle="Real-time loyalty program metrics, point velocity, and redemption insights."
      actions={
        <>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="px-4 py-2.5 glass-effect rounded-xl text-sm font-medium hover:bg-white/10 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Download size={16} />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={() => loadAnalytics(true)}
            disabled={loading}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold transition-all shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
        </>
      }
    >
      {/* Low stock alert banner */}
      {kpis && kpis.lowStockRewards > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <AlertTriangle size={18} className="text-amber-400 shrink-0" />
            <p className="text-sm text-amber-200">
              <strong>{kpis.lowStockRewards} reward(s)</strong> have low inventory (5 or fewer units remaining).
            </p>
          </div>
          <Link
            href="/inventory"
            className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline underline-offset-4 shrink-0"
          >
            Manage Inventory →
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-7">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <GlassCard key={card.title} hover className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className={`p-2.5 rounded-xl ${card.iconBg}`}>
                  <Icon size={20} />
                </div>
                <Sparkles size={14} className="text-white/15" />
              </div>
              <p className="text-xs font-medium text-gray-400">{card.title}</p>
              <h3 className="text-2xl font-bold text-white mt-1 tracking-tight">{card.value}</h3>
              <p className="text-xs text-gray-500 mt-1.5">{card.sub}</p>
            </GlassCard>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-7">
        <GlassCard className="xl:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-lg font-semibold text-white">14-Day Point Velocity</h3>
              <p className="text-xs text-gray-400 mt-0.5">Daily points issued vs. redeemed across all members</p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-emerald-300">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Earned
              </span>
              <span className="flex items-center gap-1.5 text-indigo-300">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-400" /> Redeemed
              </span>
            </div>
          </div>

          <div className="h-[270px] w-full">
            {data?.dailyTrends ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.dailyTrends} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
                  <defs>
                    <linearGradient id="earnGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#14141d',
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#f4f4f8',
                    }}
                    itemStyle={{ color: '#e2e8f0' }}
                    labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                  />
                  <Area type="monotone" dataKey="earned" name="Points Earned" stroke="#10b981" strokeWidth={2} fill="url(#earnGrad)" />
                  <Area type="monotone" dataKey="spent" name="Points Redeemed" stroke="#6366f1" strokeWidth={2} fill="url(#spendGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-gray-500">Loading chart...</div>
            )}
          </div>
        </GlassCard>

        <GlassCard className="xl:col-span-1 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Member Tier Distribution</h3>
            <p className="text-xs text-gray-400 mt-0.5 mb-4">Customer breakdown by loyalty tier</p>
            <div className="h-[180px] w-full">
              {data?.tierDistribution ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.tierDistribution} margin={{ top: 5, right: 5, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="tier" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(255,255,255,0.06)' }}
                      contentStyle={{
                        backgroundColor: '#14141d',
                        border: '1px solid rgba(255,255,255,0.14)',
                        borderRadius: '12px',
                        fontSize: '12px',
                        color: '#f4f4f8',
                      }}
                      itemStyle={{ color: '#e2e8f0' }}
                      labelStyle={{ color: '#94a3b8', marginBottom: '4px' }}
                    />
                    <Bar dataKey="count" name="Members" radius={[8, 8, 0, 0]}>
                      {data.tierDistribution.map((entry) => (
                        <Cell key={entry.tier} fill={TIER_COLORS[entry.tier] || '#6366f1'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              ) : null}
            </div>
          </div>

          {/* Category mini summary */}
          <div className="pt-4 mt-4 border-t border-white/10">
            <p className="text-xs font-semibold text-gray-400 mb-2.5">Redemptions by Category</p>
            <div className="grid grid-cols-2 gap-2">
              {(data?.categoryBreakdown || []).map((cat) => (
                <div key={cat.type} className="px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between">
                  <span className="text-xs text-gray-300">{CATEGORY_META[cat.type]?.label || cat.type}</span>
                  <span className="text-xs font-bold text-white">{cat.redemptions}</span>
                </div>
              ))}
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Bottom Tables Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <GlassCard className="xl:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-semibold text-white">Recent Transactions</h3>
            <Link href="/transactions" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300">
              View All Ledger →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="text-gray-400 border-b border-white/10 text-xs uppercase tracking-wider">
                  <th className="pb-3 font-medium">Member</th>
                  <th className="pb-3 font-medium">Activity</th>
                  <th className="pb-3 font-medium">Points</th>
                  <th className="pb-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="text-sm divide-y divide-white/[0.05]">
                {(data?.recentTransactions || []).map((tx) => (
                  <tr key={tx.id} className="hover:bg-white/[0.025] transition-colors">
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 text-xs font-bold shrink-0">
                          {tx.user?.name?.slice(0, 2).toUpperCase() || 'U'}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-white truncate">{tx.user?.name || 'Unknown'}</p>
                          {tx.user?.tier && <TierBadge tier={tx.user.tier} size="xs" />}
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <p className="text-gray-200 font-medium">{tx.reward?.title || tx.note || tx.type}</p>
                      {tx.voucherCode && (
                        <span className="text-[11px] font-mono text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded mt-0.5 inline-block">
                          {tx.voucherCode}
                        </span>
                      )}
                    </td>
                    <td className={`py-3.5 pr-4 font-semibold whitespace-nowrap ${tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {tx.amount >= 0 ? `+${formatNumber(tx.amount)}` : formatNumber(tx.amount)} pts
                    </td>
                    <td className="py-3.5 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(tx.createdAt)}</td>
                  </tr>
                ))}
                {!loading && (!data?.recentTransactions || data.recentTransactions.length === 0) && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-gray-500">
                      No transactions recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </GlassCard>

        <GlassCard className="xl:col-span-1">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-lg font-semibold text-white">Top Rewards</h3>
            <Link href="/inventory" className="text-xs font-semibold text-indigo-400 hover:text-indigo-300">
              Catalog →
            </Link>
          </div>
          <div className="space-y-4">
            {(data?.topRewards || []).map((reward) => (
              <div
                key={reward.id}
                className="p-3.5 rounded-xl bg-white/[0.025] border border-white/[0.06] hover:border-white/15 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{reward.title}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <CategoryBadge type={reward.type} />
                      <span className="text-[11px] text-gray-400">{formatNumber(reward.pointsCost)} pts</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-indigo-300">{reward.redemptions}</p>
                    <p className="text-[10px] text-gray-500">claims</p>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-gray-500">
                  <span>Min tier: {reward.minTier}</span>
                  <span className={reward.stock <= 5 ? 'text-amber-400 font-semibold' : ''}>Stock: {reward.stock}</span>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </AdminLayout>
  );
}
