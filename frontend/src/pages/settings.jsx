import React, { useEffect, useState } from 'react';
import { Save, KeyRound, Activity, ExternalLink, CheckCircle2 } from 'lucide-react';
import AdminLayout from '@/components/AdminLayout';
import GlassCard from '@/components/GlassCard';
import { TierBadge } from '@/components/Badges';
import api, { API_DOCS_URL, formatNumber, getErrorMessage } from '@/utils/api';
import { useAuthStore, useToastStore } from '@/data/store';

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [tiers, setTiers] = useState([]);
  const [health, setHealth] = useState(null);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    Promise.all([api.get('/analytics/tiers'), api.get('/health')])
      .then(([tierRes, healthRes]) => {
        setTiers(tierRes.data);
        setHealth(healthRes.data);
      })
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch('/auth/profile', { name, phone });
      setUser({ ...user, ...data });
      addToast({ type: 'success', title: 'Profile updated', message: 'Your admin details were saved.' });
    } catch (error) {
      addToast({ type: 'error', title: 'Update failed', message: getErrorMessage(error) });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      addToast({ type: 'success', title: 'Password updated', message: 'Use your new password on next sign-in.' });
    } catch (error) {
      addToast({ type: 'error', title: 'Password change failed', message: getErrorMessage(error) });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AdminLayout
      title="Settings & Program Rules"
      subtitle="Manage your admin credentials, inspect loyalty tier rules, and verify backend health."
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Profile Form */}
        <GlassCard>
          <h3 className="text-lg font-semibold text-white mb-4">Admin Profile</h3>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Email Address</label>
              <input
                type="email"
                value={user?.email || ''}
                disabled
                className="w-full bg-white/[0.02] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Display Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">Contact Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081100001000"
                className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
            >
              <Save size={15} />
              <span>{savingProfile ? 'Saving...' : 'Save Profile'}</span>
            </button>
          </form>
        </GlassCard>

        {/* Password & System Health */}
        <div className="space-y-6">
          <GlassCard>
            <h3 className="text-lg font-semibold text-white mb-4">Change Password</h3>
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">New Password (min 6 chars)</label>
                <input
                  type="password"
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-white/[0.04] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="px-4 py-2.5 bg-white/10 hover:bg-white/15 border border-white/15 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-all cursor-pointer disabled:opacity-60"
              >
                <KeyRound size={15} />
                <span>{savingPassword ? 'Updating...' : 'Update Password'}</span>
              </button>
            </form>
          </GlassCard>

          <GlassCard className="p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400">
                  <Activity size={18} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">Backend API Status</p>
                  <p className="text-xs text-emerald-300 flex items-center gap-1 mt-0.5">
                    <CheckCircle2 size={12} />
                    <span>{health ? `${health.status} • PostgreSQL ${health.database}` : 'Checking...'}</span>
                  </p>
                </div>
              </div>
              <a
                href={API_DOCS_URL}
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Swagger UI</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </GlassCard>
        </div>
      </div>

      {/* Loyalty Tier Matrix */}
      <GlassCard>
        <div className="mb-5">
          <h3 className="text-lg font-semibold text-white">Loyalty Tier Architecture</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Members automatically level up based on lifetime points earned; spending points never downgrades a tier.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {tiers.map((tier) => (
            <div key={tier.name} className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <TierBadge tier={tier.name} />
                  <span className="text-xs font-bold text-indigo-300">{tier.multiplier}x pts</span>
                </div>
                <p className="text-xs text-gray-400 mb-3">
                  Threshold: <strong className="text-white">{formatNumber(tier.minLifetimePoints)}</strong> lifetime pts
                </p>
                <ul className="space-y-1.5 text-xs text-gray-300">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-1.5">
                      <span className="text-indigo-400">•</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </AdminLayout>
  );
}
