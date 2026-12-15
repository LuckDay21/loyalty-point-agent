import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Coins,
  UserCheck,
  UserX,
  X,
  Sparkles,
  Plus,
  Minus,
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import GlassCard from '@/components/GlassCard';
import { TierBadge } from '@/components/Badges';
import api, { formatNumber, formatDateTime, getErrorMessage } from '@/utils/api';
import { useToastStore } from '@/data/store';

const TIERS = ['ALL', 'BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];

export default function UsersPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState('ALL');

  // Point award/adjust modal state
  const [selectedUser, setSelectedUser] = useState(null);
  const [direction, setDirection] = useState('EARN'); // EARN | DEDUCT
  const [pointsInput, setPointsInput] = useState('1000');
  const [applyMultiplier, setApplyMultiplier] = useState(true);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (tierFilter !== 'ALL') params.set('tier', tierFilter);
      const { data } = await api.get(`/users?${params.toString()}`);
      setUsers(data);
    } catch (error) {
      addToast({ type: 'error', title: 'Could not load members', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, [search, tierFilter, addToast]);

  useEffect(() => {
    const t = setTimeout(loadUsers, 200);
    return () => clearTimeout(t);
  }, [loadUsers]);

  const handleToggleActive = async (member) => {
    try {
      const { data } = await api.patch(`/users/${member.id}`, { isActive: !member.isActive });
      setUsers((prev) => prev.map((u) => (u.id === member.id ? { ...u, isActive: data.isActive } : u)));
      addToast({
        type: 'info',
        title: data.isActive ? 'Member activated' : 'Member deactivated',
        message: `${member.name} is now ${data.isActive ? 'active' : 'suspended'}.`,
      });
    } catch (error) {
      addToast({ type: 'error', title: 'Action failed', message: getErrorMessage(error) });
    }
  };

  const handleAdjustPoints = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    const raw = parseInt(pointsInput, 10);
    if (!raw || raw <= 0) {
      addToast({ type: 'error', title: 'Invalid points', message: 'Enter a positive integer.' });
      return;
    }

    const signedAmount = direction === 'EARN' ? raw : -raw;
    setSubmitting(true);
    try {
      const { data } = await api.post(`/users/${selectedUser.id}/points`, {
        amount: signedAmount,
        note: note.trim() || undefined,
        applyMultiplier: direction === 'EARN' ? applyMultiplier : false,
      });

      setUsers((prev) => prev.map((u) => (u.id === selectedUser.id ? { ...u, ...data.user } : u)));
      addToast({
        type: 'success',
        title: data.tierUpgraded
          ? `Tier Upgraded to ${data.user.tier}!`
          : direction === 'EARN'
          ? 'Points awarded'
          : 'Points deducted',
        message: `${selectedUser.name} now has ${formatNumber(data.user.points)} pts.`,
      });
      setSelectedUser(null);
      setNote('');
    } catch (error) {
      addToast({ type: 'error', title: 'Point adjustment failed', message: getErrorMessage(error) });
    } finally {
      setSubmitting(false);
    }
  };

  const previewMultiplier = selectedUser?.tierProgress?.multiplier || 1;
  const parsedAmount = Math.max(0, parseInt(pointsInput, 10) || 0);
  const effectiveDelta =
    direction === 'EARN'
      ? Math.round(parsedAmount * (applyMultiplier ? previewMultiplier : 1))
      : -parsedAmount;

  return (
    <AdminLayout
      title="Members & Point Awards"
      subtitle="Search customers, inspect tier progression, and award or adjust loyalty points."
    >
      {/* Filters Bar */}
      <GlassCard className="p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={17} className="absolute left-3.5 top-3 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, or phone..."
              className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {TIERS.map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setTierFilter(tier)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  tierFilter === tier
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {tier === 'ALL' ? 'All Tiers' : tier}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Members Table */}
      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-gray-400 border-b border-white/10 text-xs uppercase tracking-wider bg-white/[0.02]">
                <th className="py-4 px-5 font-medium">Member</th>
                <th className="py-4 px-4 font-medium">Tier &amp; Progress</th>
                <th className="py-4 px-4 font-medium">Available Pts</th>
                <th className="py-4 px-4 font-medium">Lifetime Pts</th>
                <th className="py-4 px-4 font-medium">Status</th>
                <th className="py-4 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-white/[0.06]">
              {users.map((member) => (
                <tr key={member.id} className="hover:bg-white/[0.025] transition-colors">
                  <td className="py-4 px-5">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border border-white/10 flex items-center justify-center font-bold text-xs text-indigo-200 shrink-0">
                        {member.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white truncate">{member.name}</p>
                          {member.role === 'ADMIN' && (
                            <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                              Admin
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-400 truncate">{member.email}</p>
                        {member.phone && <p className="text-[11px] text-gray-500">{member.phone}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="space-y-1.5 min-w-[140px]">
                      <TierBadge tier={member.tier} />
                      <div className="w-32 h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full"
                          style={{ width: `${member.tierProgress?.progressPercent || 0}%` }}
                        />
                      </div>
                      <p className="text-[11px] text-gray-500">
                        {member.tierProgress?.nextTier
                          ? `${formatNumber(member.tierProgress.pointsToNext)} pts to ${member.tierProgress.nextTier}`
                          : 'Top VIP Tier'}
                      </p>
                    </div>
                  </td>
                  <td className="py-4 px-4 font-bold text-white whitespace-nowrap">
                    {formatNumber(member.points)} <span className="text-xs font-normal text-gray-400">pts</span>
                  </td>
                  <td className="py-4 px-4 text-gray-300 whitespace-nowrap">
                    {formatNumber(member.lifetimePoints)} pts
                  </td>
                  <td className="py-4 px-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        member.isActive
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/25'
                          : 'bg-rose-500/15 text-rose-300 border-rose-500/25'
                      }`}
                    >
                      {member.isActive ? 'Active' : 'Suspended'}
                    </span>
                    <p className="text-[10px] text-gray-500 mt-1 whitespace-nowrap">Joined {formatDateTime(member.createdAt).split(',')[0]}</p>
                  </td>
                  <td className="py-4 px-5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedUser(member);
                          setDirection('EARN');
                          setPointsInput('1000');
                          setApplyMultiplier(true);
                          setNote('');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/30 text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer"
                      >
                        <Coins size={14} />
                        <span>Award / Adjust</span>
                      </button>
                      {member.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={() => handleToggleActive(member)}
                          title={member.isActive ? 'Suspend member' : 'Activate member'}
                          className={`p-2 rounded-xl border transition-all cursor-pointer ${
                            member.isActive
                              ? 'bg-white/5 border-white/10 text-gray-400 hover:text-rose-400 hover:border-rose-500/30'
                              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                          }`}
                        >
                          {member.isActive ? <UserX size={15} /> : <UserCheck size={15} />}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && users.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-gray-500">
                    No members match your current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      {/* Award / Adjust Points Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[#12121a] border border-white/12 rounded-3xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-lg font-bold text-white">Adjust Loyalty Points</h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  {selectedUser.name} • Balance: <strong className="text-white">{formatNumber(selectedUser.points)} pts</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAdjustPoints} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-white/[0.04] border border-white/10">
                <button
                  type="button"
                  onClick={() => setDirection('EARN')}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    direction === 'EARN' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Plus size={14} /> Award Points
                </button>
                <button
                  type="button"
                  onClick={() => setDirection('DEDUCT')}
                  className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    direction === 'DEDUCT' ? 'bg-rose-600 text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  <Minus size={14} /> Deduct Points
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Base Point Amount</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  value={pointsInput}
                  onChange={(e) => setPointsInput(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  required
                />
              </div>

              {direction === 'EARN' && (
                <label className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 cursor-pointer">
                  <div className="flex items-center gap-2.5">
                    <Sparkles size={16} className="text-indigo-400" />
                    <div>
                      <p className="text-xs font-semibold text-white">Apply {selectedUser.tier} Tier Multiplier</p>
                      <p className="text-[11px] text-indigo-300">{previewMultiplier}x earning rate</p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={applyMultiplier}
                    onChange={(e) => setApplyMultiplier(e.target.checked)}
                    className="w-4 h-4 accent-indigo-500"
                  />
                </label>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Ledger Note / Reference</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g., Invoice #INV-3081 purchase bonus"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              {/* Preview Box */}
              <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs">
                <span className="text-gray-400">Resulting Balance</span>
                <span className="font-bold text-white">
                  {formatNumber(selectedUser.points)} →{' '}
                  <span className={effectiveDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                    {formatNumber(Math.max(0, selectedUser.points + effectiveDelta))} pts
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 cursor-pointer disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Confirm Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
