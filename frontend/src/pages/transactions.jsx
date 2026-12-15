import React, { useCallback, useEffect, useState } from 'react';
import { Search, Download, Copy, Check, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import GlassCard from '@/components/GlassCard';
import { StatusBadge, TierBadge } from '@/components/Badges';
import api, { formatNumber, formatDateTime, getErrorMessage } from '@/utils/api';
import { useToastStore } from '@/data/store';

export default function TransactionsPage() {
  const addToast = useToastStore((s) => s.addToast);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [copiedId, setCopiedId] = useState(null);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      const { data } = await api.get(`/transactions?${params.toString()}`);
      setTransactions(data);
    } catch (error) {
      addToast({ type: 'error', title: 'Could not load transactions', message: getErrorMessage(error) });
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, addToast]);

  useEffect(() => {
    const t = setTimeout(loadTransactions, 200);
    return () => clearTimeout(t);
  }, [loadTransactions]);

  const copyVoucher = async (tx) => {
    if (!tx.voucherCode) return;
    try {
      await navigator.clipboard.writeText(tx.voucherCode);
      setCopiedId(tx.id);
      addToast({ type: 'success', title: 'Copied!', message: `Voucher ${tx.voucherCode} copied to clipboard.` });
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      addToast({ type: 'error', title: 'Copy failed', message: 'Clipboard unavailable.' });
    }
  };

  const handleExport = async () => {
    try {
      const res = await api.get('/transactions/export', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `loyalty-ledger-${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      addToast({ type: 'error', title: 'Export failed', message: getErrorMessage(error) });
    }
  };

  return (
    <AdminLayout
      title="Transaction Ledger"
      subtitle="Immutable audit log of all point issuances, reward redemptions, and fulfillment voucher codes."
      actions={
        <button
          type="button"
          onClick={handleExport}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold shadow-[0_0_20px_rgba(99,102,241,0.35)] flex items-center gap-2 transition-all cursor-pointer"
        >
          <Download size={16} />
          <span>Export CSV</span>
        </button>
      }
    >
      <GlassCard className="p-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 md:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search size={17} className="absolute left-3.5 top-3 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user, reward, voucher code, or phone..."
              className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>
          <div className="flex items-center gap-1.5">
            {['ALL', 'EARN', 'SPEND'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  typeFilter === t
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25'
                    : 'bg-white/[0.04] text-gray-400 hover:text-white hover:bg-white/10'
                }`}
              >
                {t === 'ALL' ? 'All Types' : t === 'EARN' ? 'Points Earned' : 'Redemptions'}
              </button>
            ))}
          </div>
        </div>
      </GlassCard>

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-gray-400 border-b border-white/10 text-xs uppercase tracking-wider bg-white/[0.02]">
                <th className="py-4 px-5 font-medium">Member</th>
                <th className="py-4 px-4 font-medium">Type &amp; Details</th>
                <th className="py-4 px-4 font-medium">Voucher / Target</th>
                <th className="py-4 px-4 font-medium">Points</th>
                <th className="py-4 px-4 font-medium">Balance After</th>
                <th className="py-4 px-4 font-medium">Status</th>
                <th className="py-4 px-5 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-white/[0.06]">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-white/[0.025] transition-colors">
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-white">{tx.user?.name || 'Unknown'}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-gray-500">{tx.user?.email}</span>
                      {tx.user?.tier && <TierBadge tier={tx.user.tier} size="xs" />}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`p-1 rounded-lg ${
                          tx.type === 'EARN' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
                        }`}
                      >
                        {tx.type === 'EARN' ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                      </span>
                      <div>
                        <p className="font-medium text-gray-100">{tx.reward?.title || tx.note || tx.type}</p>
                        {tx.reward && tx.note && <p className="text-xs text-gray-500">{tx.note}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    {tx.voucherCode ? (
                      <button
                        type="button"
                        onClick={() => copyVoucher(tx)}
                        className="inline-flex items-center gap-1.5 font-mono text-xs bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 px-2.5 py-1 rounded-lg cursor-pointer transition-all whitespace-nowrap"
                      >
                        <span>{tx.voucherCode}</span>
                        {copiedId === tx.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                      </button>
                    ) : (
                      <span className="text-xs text-gray-500">—</span>
                    )}
                    {tx.targetNumber && <p className="text-[11px] text-gray-400 mt-1">Target: {tx.targetNumber}</p>}
                  </td>
                  <td className={`py-3.5 px-4 font-bold whitespace-nowrap ${tx.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {tx.amount >= 0 ? `+${formatNumber(tx.amount)}` : formatNumber(tx.amount)} pts
                  </td>
                  <td className="py-3.5 px-4 text-gray-300 whitespace-nowrap">{formatNumber(tx.balanceAfter)} pts</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={tx.status} />
                  </td>
                  <td className="py-3.5 px-5 text-xs text-gray-500 whitespace-nowrap">{formatDateTime(tx.createdAt)}</td>
                </tr>
              ))}
              {!loading && transactions.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-gray-500">
                    No transactions match your filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </AdminLayout>
  );
}
