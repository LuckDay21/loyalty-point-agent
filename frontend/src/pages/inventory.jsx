import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  PackagePlus,
  X,
  Star,
  AlertTriangle,
} from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import GlassCard from '@/components/GlassCard';
import { CategoryBadge, TierBadge } from '@/components/Badges';
import api, { formatNumber, formatIdr, getErrorMessage } from '@/utils/api';
import { useToastStore } from '@/data/store';

const CATEGORIES = ['ALL', 'PULSA', 'DATA', 'VOUCHER', 'EWALLET'];
const EMPTY_FORM = {
  title: '',
  description: '',
  provider: '',
  type: 'VOUCHER',
  pointsCost: 1500,
  valueIdr: 50000,
  stock: 25,
  minTier: 'BRONZE',
  featured: false,
  isActive: true,
};

export default function InventoryPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadRewards = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ includeInactive: 'true' });
      if (category !== 'ALL') params.set('type', category);
      if (search.trim()) params.set('search', search.trim());
      const { data } = await api.get(`/rewards?${params.toString()}`);
      setRewards(data);
    } catch (error) {
      addToast({ type: 'error', title: 'Failed to load inventory', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, [category, search, addToast]);

  useEffect(() => {
    const t = setTimeout(loadRewards, 180);
    return () => clearTimeout(t);
  }, [loadRewards]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (reward) => {
    setEditingId(reward.id);
    setForm({
      title: reward.title,
      description: reward.description,
      provider: reward.provider || '',
      type: reward.type,
      pointsCost: reward.pointsCost,
      valueIdr: reward.valueIdr || 0,
      stock: reward.stock,
      minTier: reward.minTier || 'BRONZE',
      featured: Boolean(reward.featured),
      isActive: Boolean(reward.isActive),
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        pointsCost: Number(form.pointsCost),
        valueIdr: Number(form.valueIdr),
        stock: Number(form.stock),
      };

      if (editingId) {
        const { data } = await api.put(`/rewards/${editingId}`, payload);
        setRewards((prev) => prev.map((r) => (r.id === editingId ? data : r)));
        addToast({ type: 'success', title: 'Reward updated', message: `${data.title} saved.` });
      } else {
        const { data } = await api.post('/rewards', payload);
        setRewards((prev) => [data, ...prev]);
        addToast({ type: 'success', title: 'Reward created', message: `${data.title} added to catalog.` });
      }
      setModalOpen(false);
    } catch (error) {
      addToast({ type: 'error', title: 'Save failed', message: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRestock = async (reward, delta = 10) => {
    try {
      const { data } = await api.put(`/rewards/${reward.id}`, { stock: reward.stock + delta });
      setRewards((prev) => prev.map((r) => (r.id === reward.id ? data : r)));
      addToast({ type: 'success', title: 'Stock updated', message: `${reward.title} now has ${data.stock} units.` });
    } catch (error) {
      addToast({ type: 'error', title: 'Restock failed', message: getErrorMessage(error) });
    }
  };

  const handleDelete = async (reward) => {
    if (!window.confirm(`Delete "${reward.title}"? Past transaction logs will still be preserved.`)) return;
    try {
      await api.delete(`/rewards/${reward.id}`);
      setRewards((prev) => prev.filter((r) => r.id !== reward.id));
      addToast({ type: 'info', title: 'Reward deleted', message: `${reward.title} removed.` });
    } catch (error) {
      addToast({ type: 'error', title: 'Delete failed', message: getErrorMessage(error) });
    }
  };

  return (
    <AdminLayout
      title="Reward Inventory"
      subtitle="Create, price, restock, and gate digital rewards across Pulsa, Data, Vouchers, and E-Wallets."
      actions={
        <button
          type="button"
          onClick={openCreateModal}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center gap-2 transition-all cursor-pointer"
        >
          <Plus size={17} />
          <span>Add Reward</span>
        </button>
      }
    >
      {/* Filters */}
      <GlassCard className="p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={17} className="absolute left-3.5 top-3 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rewards or provider..."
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
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {cat === 'ALL' ? 'All Categories' : cat}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      {/* Rewards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {rewards.map((reward) => {
          const lowStock = reward.stock <= 5;
          return (
            <GlassCard key={reward.id} hover className={`flex flex-col justify-between p-5 ${!reward.isActive ? 'opacity-60' : ''}`}>
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <CategoryBadge type={reward.type} />
                    <TierBadge tier={reward.minTier} size="xs" />
                  </div>
                  <div className="flex items-center gap-1">
                    {reward.featured && (
                      <span className="p-1 rounded-lg bg-amber-500/15 text-amber-300" title="Featured">
                        <Star size={13} fill="currentColor" />
                      </span>
                    )}
                    {!reward.isActive && (
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-white/10 text-gray-400">
                        Hidden
                      </span>
                    )}
                  </div>
                </div>

                <h3 className="text-base font-bold text-white leading-snug">{reward.title}</h3>
                {reward.provider && <p className="text-xs text-indigo-300 mt-0.5">{reward.provider}</p>}
                <p className="text-xs text-gray-400 mt-2 line-clamp-2 leading-relaxed">{reward.description}</p>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-extrabold text-white">
                      {formatNumber(reward.pointsCost)} <span className="text-xs font-medium text-indigo-300">pts</span>
                    </p>
                    {reward.valueIdr > 0 && <p className="text-[11px] text-gray-500">Est. {formatIdr(reward.valueIdr)}</p>}
                  </div>
                  <div className="text-right">
                    <p className={`text-sm font-bold flex items-center justify-end gap-1 ${lowStock ? 'text-amber-400' : 'text-emerald-400'}`}>
                      {lowStock && <AlertTriangle size={13} />}
                      <span>{reward.stock} in stock</span>
                    </p>
                    <p className="text-[11px] text-gray-500">{reward.redemptionCount || 0} redeemed</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickRestock(reward, 10)}
                    className="flex-1 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/25 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <PackagePlus size={14} />
                    <span>+10 Stock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(reward)}
                    className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-gray-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <Edit3 size={14} />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(reward)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/15 border border-white/10 hover:border-rose-500/30 text-gray-400 hover:text-rose-400 transition-all cursor-pointer"
                    aria-label="Delete reward"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {!loading && rewards.length === 0 && (
        <GlassCard className="text-center py-12">
          <p className="text-gray-400 text-sm">No rewards match your search.</p>
        </GlassCard>
      )}

      {/* Add / Edit Reward Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div className="w-full max-w-lg bg-[#12121a] border border-white/12 rounded-3xl p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-bold text-white">{editingId ? 'Edit Reward' : 'Create New Reward'}</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Reward Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="GoPay Balance Rp 50.000"
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Explain redemption terms or coverage..."
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">Category</label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value })}
                    className="w-full bg-[#191924] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="PULSA">PULSA</option>
                    <option value="DATA">DATA</option>
                    <option value="VOUCHER">VOUCHER</option>
                    <option value="EWALLET">EWALLET</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">Provider / Brand</label>
                  <input
                    type="text"
                    value={form.provider}
                    onChange={(e) => setForm({ ...form, provider: e.target.value })}
                    placeholder="Telkomsel, GoPay, Starbucks..."
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">Points Cost</label>
                  <input
                    type="number"
                    min={1}
                    value={form.pointsCost}
                    onChange={(e) => setForm({ ...form, pointsCost: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1.5">Min Tier</label>
                  <select
                    value={form.minTier}
                    onChange={(e) => setForm({ ...form, minTier: e.target.value })}
                    className="w-full bg-[#191924] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  >
                    <option value="BRONZE">BRONZE</option>
                    <option value="SILVER">SILVER</option>
                    <option value="GOLD">GOLD</option>
                    <option value="PLATINUM">PLATINUM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Estimated Value (IDR)</label>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={form.valueIdr}
                  onChange={(e) => setForm({ ...form, valueIdr: e.target.value })}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="accent-indigo-500 w-4 h-4"
                  />
                  Featured reward
                </label>
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="accent-indigo-500 w-4 h-4"
                  />
                  Active in catalog
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-gray-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Reward'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
