import React, { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import {
  Sparkles,
  LogOut,
  Gift,
  History,
  User,
  Search,
  Lock,
  Copy,
  Check,
  X,
  ArrowUpRight,
  ArrowDownRight,
  LayoutDashboard,
  CheckCircle2,
  Ticket,
  Phone,
  Save,
} from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { TierBadge, CategoryBadge, TIER_META } from '@/components/Badges';
import api, { formatNumber, formatIdr, formatDateTime, getErrorMessage } from '@/utils/api';
import { useAuthStore, useToastStore } from '@/data/store';

const TIER_ORDER = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];
const CATEGORIES = ['ALL', 'PULSA', 'DATA', 'VOUCHER', 'EWALLET'];
const NEEDS_TARGET = new Set(['PULSA', 'DATA', 'EWALLET']);

export default function CustomerPortalPage() {
  const router = useRouter();
  const { user, hydrated, setUser, refreshUser, logout } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);

  const [tab, setTab] = useState('catalog'); // catalog | history | profile
  const [rewards, setRewards] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');

  // Redeem modal & receipt state
  const [redeemTarget, setRedeemTarget] = useState(null);
  const [targetNumber, setTargetNumber] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

  // Profile form state
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace('/');
    } else {
      setProfileName(user.name || '');
      setProfilePhone(user.phone || '');
    }
  }, [hydrated, user, router]);

  const loadPortalData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'ALL') params.set('type', category);
      if (search.trim()) params.set('search', search.trim());

      const [rewardsRes, txRes] = await Promise.all([
        api.get(`/rewards?${params.toString()}`),
        api.get('/transactions'),
      ]);
      setRewards(rewardsRes.data);
      setTransactions(txRes.data);
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load portal data', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, [category, search, addToast]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(loadPortalData, 150);
    return () => clearTimeout(t);
  }, [user, loadPortalData]);

  const openRedeemModal = (reward) => {
    setRedeemTarget(reward);
    setTargetNumber(user?.phone || '');
    setReceipt(null);
  };

  const handleConfirmRedeem = async (e) => {
    e.preventDefault();
    if (!redeemTarget) return;
    setRedeeming(true);
    try {
      const { data } = await api.post('/transactions/redeem', {
        rewardId: redeemTarget.id,
        targetNumber: NEEDS_TARGET.has(redeemTarget.type) ? targetNumber.trim() : undefined,
      });
      setUser({ ...user, ...data.user });
      setReceipt(data.transaction);
      setRewards((prev) =>
        prev.map((r) =>
          r.id === redeemTarget.id ? { ...r, stock: Math.max(0, r.stock - 1) } : r
        )
      );
      setTransactions((prev) => [data.transaction, ...prev]);
      addToast({
        type: 'success',
        title: 'Reward Redeemed!',
        message: `Voucher ${data.transaction.voucherCode} is ready to use.`,
      });
    } catch (error) {
      addToast({ type: 'error', title: 'Redemption failed', message: getErrorMessage(error) });
    } finally {
      setRedeeming(false);
    }
  };

  const handleCopyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      addToast({ type: 'success', title: 'Code copied', message: code });
      setTimeout(() => setCopiedCode(null), 1800);
    } catch {
      addToast({ type: 'error', title: 'Copy failed', message: 'Clipboard not accessible.' });
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', { name: profileName, phone: profilePhone });
      setUser({ ...user, ...data });
      await refreshUser();
      addToast({ type: 'success', title: 'Profile updated', message: 'Your contact details are saved.' });
    } catch (error) {
      addToast({ type: 'error', title: 'Update failed', message: getErrorMessage(error) });
    } finally {
      setSavingProfile(false);
    }
  };

  if (!hydrated || !user) {
    return (
      <div className="min-h-screen bg-[#09090d] flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading your loyalty portal...</p>
      </div>
    );
  }

  const tierMeta = TIER_META[user.tier] || TIER_META.BRONZE;
  const userTierIdx = TIER_ORDER.indexOf(user.tier || 'BRONZE');
  const progress = user.tierProgress || { progressPercent: 0, pointsToNext: 0, nextTier: null, multiplier: 1, perks: [] };

  return (
    <div className="min-h-screen bg-[#09090d] text-white relative">
      <Head>
        <title>Member Portal | LoyaltyPoint Agent</title>
      </Head>

      {/* Ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-32 left-1/4 w-[420px] h-[420px] rounded-full bg-indigo-600/15 blur-[130px]" />
        <div className="absolute bottom-0 right-1/4 w-[380px] h-[380px] rounded-full bg-purple-600/12 blur-[130px]" />
      </div>

      {/* Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#09090d]/85 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <Sparkles size={18} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-extrabold leading-none">
                Loyalty<span className="gradient-text">Point</span>
              </h1>
              <p className="text-[11px] text-gray-400">Member Rewards Portal</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {user.role === 'ADMIN' && (
              <Link
                href="/dashboard"
                className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold flex items-center gap-1.5"
              >
                <LayoutDashboard size={14} />
                <span className="hidden sm:inline">Admin Console</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/');
              }}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/15 border border-white/10 hover:border-rose-500/30 text-gray-300 hover:text-rose-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all"
            >
              <LogOut size={14} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-7 relative z-10">
        {/* Hero Membership Card */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className={`rounded-3xl p-6 sm:p-8 bg-gradient-to-br ${tierMeta.cardGradient} border border-white/15 shadow-2xl mb-8 relative overflow-hidden`}
        >
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5 mb-3">
                <TierBadge tier={user.tier} />
                <span className="text-xs font-semibold text-white/80 bg-black/25 px-2.5 py-0.5 rounded-full">
                  {progress.multiplier}x Point Multiplier
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                Hello, {user.name}
              </h2>
              <p className="text-sm text-white/75 mt-1">
                Redeem your points instantly for Pulsa, Data Packages, E-Wallet top-ups, and exclusive vouchers.
              </p>

              {/* Tier progress bar */}
              <div className="mt-5 max-w-md">
                <div className="flex items-center justify-between text-xs text-white/85 mb-1.5">
                  <span>Lifetime earned: <strong>{formatNumber(user.lifetimePoints)} pts</strong></span>
                  <span>
                    {progress.nextTier
                      ? `${formatNumber(progress.pointsToNext)} pts to ${progress.nextTier}`
                      : 'Maximum VIP Tier Reached'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-black/30 overflow-hidden">
                  <div
                    className="h-full bg-white rounded-full transition-all duration-500"
                    style={{ width: `${progress.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 lg:text-right bg-black/25 backdrop-blur-md rounded-2xl p-5 border border-white/15">
              <p className="text-xs uppercase tracking-wider text-white/70 font-semibold">Available Balance</p>
              <p className="text-4xl sm:text-5xl font-black text-white mt-1 tracking-tight">
                {formatNumber(user.points)}
                <span className="text-base font-semibold text-white/75 ml-1.5">pts</span>
              </p>
              <div className="mt-3 flex flex-wrap lg:justify-end gap-2">
                {(progress.perks || []).slice(0, 2).map((perk) => (
                  <span key={perk} className="text-[11px] bg-white/10 text-white/90 px-2.5 py-1 rounded-lg">
                    {perk}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {/* Portal Tabs */}
        <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1">
          {[
            { id: 'catalog', label: 'Rewards Catalog', icon: Gift },
            { id: 'history', label: `My Vouchers & History (${transactions.length})`, icon: History },
            { id: 'profile', label: 'Account Profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 whitespace-nowrap transition-all cursor-pointer ${
                  tab === item.id
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30'
                    : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/10 border border-white/[0.08]'
                }`}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: REWARDS CATALOG */}
        {tab === 'catalog' && (
          <div>
            <GlassCard className="p-4 mb-6">
              <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search size={17} className="absolute left-3.5 top-3 text-gray-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Pulsa, GoPay, Starbucks..."
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        category === cat
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {cat === 'ALL' ? 'All Rewards' : cat}
                    </button>
                  ))}
                </div>
              </div>
            </GlassCard>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {rewards.map((reward) => {
                const reqIdx = TIER_ORDER.indexOf(reward.minTier || 'BRONZE');
                const tierLocked = userTierIdx < reqIdx;
                const outOfStock = reward.stock <= 0;
                const canAfford = user.points >= reward.pointsCost;
                const disabled = tierLocked || outOfStock || !canAfford;

                return (
                  <GlassCard key={reward.id} hover className="flex flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <CategoryBadge type={reward.type} />
                        {reward.minTier !== 'BRONZE' && <TierBadge tier={reward.minTier} size="xs" />}
                      </div>
                      <h3 className="text-base font-bold text-white leading-snug">{reward.title}</h3>
                      {reward.provider && <p className="text-xs text-indigo-300 mt-0.5">{reward.provider}</p>}
                      <p className="text-xs text-gray-400 mt-2 leading-relaxed">{reward.description}</p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10 space-y-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-xl font-extrabold text-white">
                            {formatNumber(reward.pointsCost)}{' '}
                            <span className="text-xs font-medium text-indigo-300">pts</span>
                          </p>
                          {reward.valueIdr > 0 && (
                            <p className="text-[11px] text-gray-500">Value {formatIdr(reward.valueIdr)}</p>
                          )}
                        </div>
                        <span className={`text-xs font-semibold ${outOfStock ? 'text-rose-400' : 'text-gray-400'}`}>
                          {outOfStock ? 'Out of stock' : `${reward.stock} left`}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => openRedeemModal(reward)}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                          disabled
                            ? 'bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed'
                            : 'bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white shadow-lg shadow-indigo-500/25 cursor-pointer'
                        }`}
                      >
                        {tierLocked ? (
                          <>
                            <Lock size={13} />
                            <span>Requires {reward.minTier} Tier</span>
                          </>
                        ) : outOfStock ? (
                          <span>Out of Stock</span>
                        ) : !canAfford ? (
                          <span>Need {formatNumber(reward.pointsCost - user.points)} more pts</span>
                        ) : (
                          <>
                            <Gift size={14} />
                            <span>Redeem Now</span>
                          </>
                        )}
                      </button>
                    </div>
                  </GlassCard>
                );
              })}
            </div>
            {!loading && rewards.length === 0 && (
              <GlassCard className="text-center py-12 text-sm text-gray-400">
                No rewards found matching your filter.
              </GlassCard>
            )}
          </div>
        )}

        {/* TAB 2: MY VOUCHERS & TRANSACTION HISTORY */}
        {tab === 'history' && (
          <div className="space-y-4">
            {transactions.map((tx) => (
              <GlassCard key={tx.id} className="p-4 sm:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`p-2.5 rounded-xl shrink-0 ${
                        tx.type === 'EARN' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-indigo-500/15 text-indigo-300'
                      }`}
                    >
                      {tx.type === 'EARN' ? <ArrowUpRight size={18} /> : <Ticket size={18} />}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{tx.reward?.title || tx.note || tx.type}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDateTime(tx.createdAt)}</p>
                      {tx.targetNumber && (
                        <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                          <Phone size={12} /> Sent to: <span className="text-gray-200">{tx.targetNumber}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2">
                    <span className={`text-base font-bold ${tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {tx.amount >= 0 ? `+${formatNumber(tx.amount)}` : formatNumber(tx.amount)} pts
                    </span>
                    {tx.voucherCode && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(tx.voucherCode)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 px-3 py-1 rounded-lg cursor-pointer"
                      >
                        <span>{tx.voucherCode}</span>
                        {copiedCode === tx.voucherCode ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            ))}
            {transactions.length === 0 && (
              <GlassCard className="text-center py-12 text-sm text-gray-400">
                You haven&apos;t made any point transactions yet.
              </GlassCard>
            )}
          </div>
        )}

        {/* TAB 3: ACCOUNT PROFILE */}
        {tab === 'profile' && (
          <GlassCard className="max-w-xl">
            <h3 className="text-lg font-bold text-white mb-4">Member Profile</h3>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Email Address</label>
                <input
                  type="email"
                  value={user.email}
                  disabled
                  className="w-full bg-white/[0.02] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Full Name</label>
                <input
                  type="text"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Default Phone / E-Wallet Number</label>
                <input
                  type="tel"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  placeholder="081234567890"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
              <button
                type="submit"
                disabled={savingProfile}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Save size={15} />
                <span>{savingProfile ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </form>
          </GlassCard>
        )}
      </main>

      {/* Redeem Confirmation & Digital Receipt Modal */}
      {redeemTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#12121a] border border-white/12 rounded-3xl p-6 shadow-2xl">
            {receipt ? (
              <div className="text-center space-y-4">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <CheckCircle2 size={30} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Redemption Successful!</h3>
                  <p className="text-xs text-gray-400 mt-1">{redeemTarget.title}</p>
                </div>

                <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/30 space-y-2">
                  <p className="text-[11px] uppercase tracking-wider text-indigo-300 font-semibold">
                    Voucher / Fulfillment Code
                  </p>
                  <p className="text-xl font-mono font-extrabold text-white tracking-wider">
                    {receipt.voucherCode}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleCopyCode(receipt.voucherCode)}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-300 hover:text-white cursor-pointer"
                  >
                    {copiedCode === receipt.voucherCode ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{copiedCode === receipt.voucherCode ? 'Copied to clipboard' : 'Copy Code'}</span>
                  </button>
                </div>

                <div className="text-xs text-gray-400 flex justify-between px-2">
                  <span>Remaining Balance</span>
                  <strong className="text-white">{formatNumber(user.points)} pts</strong>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setRedeemTarget(null);
                    setReceipt(null);
                  }}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <CategoryBadge type={redeemTarget.type} />
                    <h3 className="text-lg font-bold text-white mt-2">{redeemTarget.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRedeemTarget(null)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <X size={18} />
                  </button>
                </div>

                <p className="text-xs text-gray-400 leading-relaxed mb-4">{redeemTarget.description}</p>

                <form onSubmit={handleConfirmRedeem} className="space-y-4">
                  {NEEDS_TARGET.has(redeemTarget.type) && (
                    <div>
                      <label className="block text-xs font-medium text-gray-300 mb-1.5">
                        Destination Phone / E-Wallet Number
                      </label>
                      <input
                        type="tel"
                        value={targetNumber}
                        onChange={(e) => setTargetNumber(e.target.value)}
                        placeholder="081234567890"
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        required
                      />
                    </div>
                  )}

                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Reward Cost</span>
                      <span className="font-bold text-rose-400">-{formatNumber(redeemTarget.pointsCost)} pts</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Balance After</span>
                      <span className="font-bold text-white">
                        {formatNumber(user.points - redeemTarget.pointsCost)} pts
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setRedeemTarget(null)}
                      className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={redeeming}
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 cursor-pointer disabled:opacity-60"
                    >
                      {redeeming ? 'Processing...' : 'Confirm Redemption'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
