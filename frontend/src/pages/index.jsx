import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { motion } from 'framer-motion';
import {
  Lock,
  Mail,
  User,
  Phone,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Gift,
  BarChart3,
  Zap,
  Crown,
} from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import api, { getErrorMessage, API_DOCS_URL } from '@/utils/api';
import { useAuthStore, useToastStore } from '@/data/store';

export default function HomeAuthPage() {
  const router = useRouter();
  const { user, hydrated, setSession } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!hydrated || !user) return;
    router.replace(user.role === 'ADMIN' ? '/dashboard' : '/portal');
  }, [hydrated, user, router]);

  const performLogin = async (loginEmail, loginPassword) => {
    setSubmitting(true);
    setErrorMsg('');
    try {
      const { data } = await api.post('/auth/login', {
        email: loginEmail,
        password: loginPassword,
      });
      setSession(data, data.token);
      addToast({
        type: 'success',
        title: `Welcome back, ${data.name}`,
        message: data.role === 'ADMIN' ? 'Signed in to Admin Console.' : `${data.tier} Member • ${data.points.toLocaleString()} pts available.`,
      });
      router.push(data.role === 'ADMIN' ? '/dashboard' : '/portal');
    } catch (error) {
      setErrorMsg(getErrorMessage(error, 'Invalid credentials'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'login') {
      await performLogin(email, password);
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      const { data } = await api.post('/auth/register', {
        name,
        email,
        password,
        phone,
      });
      setSession(data, data.token);
      addToast({
        type: 'success',
        title: 'Account created! +250 Welcome Points',
        message: 'Your loyalty membership is now active.',
      });
      router.push('/portal');
    } catch (error) {
      setErrorMsg(getErrorMessage(error, 'Could not create account'));
    } finally {
      setSubmitting(false);
    }
  };

  const highlights = [
    {
      icon: Crown,
      title: '4-Tier Progression Engine',
      desc: 'Automatic Bronze → Platinum upgrades based on lifetime points with earning multipliers.',
    },
    {
      icon: ShieldCheck,
      title: 'Atomic Ledger & Vouchers',
      desc: 'Race-safe Prisma transactions prevent overselling & issue unique fulfillment codes.',
    },
    {
      icon: BarChart3,
      title: 'Live Admin Analytics',
      desc: 'Real-time 14-day trend charts, inventory alerts, member point awards & CSV exports.',
    },
  ];

  return (
    <div className="min-h-screen bg-[#09090d] text-white relative overflow-hidden flex items-center justify-center p-4 sm:p-8">
      <Head>
        <title>LoyaltyPoint Agent | Full-Stack Loyalty Platform</title>
      </Head>

      {/* Ambient gradient orbs */}
      <div className="pointer-events-none absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full bg-indigo-600/20 blur-[130px]" />
      <div className="pointer-events-none absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full bg-purple-600/20 blur-[130px]" />

      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center relative z-10">
        {/* Left Portfolio Showcase Panel */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-6 space-y-6"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-semibold">
            <Sparkles size={14} />
            <span>Full-Stack Loyalty &amp; Reward Platform</span>
          </div>

          <div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Loyalty<span className="gradient-text">Point</span> Agent
            </h1>
            <p className="text-gray-400 mt-3 text-base leading-relaxed max-w-lg">
              End-to-end reward management across Web Admin Console, Customer Portal, REST API, and Expo Mobile App.
            </p>
          </div>

          <div className="space-y-3.5 pt-1">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/[0.025] border border-white/[0.07]"
                >
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center shrink-0 text-indigo-300">
                    <Icon size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 1-Click Recruiter / Demo Access */}
          <div className="pt-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3 flex items-center gap-1.5">
              <Zap size={13} className="text-amber-400" />
              <span>Instant 1-Click Demo Access</span>
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => performLogin('admin@loyalty.com', 'admin123')}
                className="group text-left p-3.5 rounded-2xl bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/30 transition-all cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300">Admin Console</span>
                  <ArrowRight size={14} className="text-indigo-300 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="text-[11px] text-gray-300 mt-1">admin@loyalty.com</p>
                <p className="text-[11px] text-gray-500">Analytics, CRUD &amp; Point Awards</p>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => performLogin('customer@loyalty.com', 'customer123')}
                className="group text-left p-3.5 rounded-2xl bg-purple-600/15 hover:bg-purple-600/25 border border-purple-500/30 transition-all cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-purple-300 flex items-center gap-1">
                    <Gift size={12} /> Customer Portal
                  </span>
                  <ArrowRight size={14} className="text-purple-300 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="text-[11px] text-gray-300 mt-1">customer@loyalty.com</p>
                <p className="text-[11px] text-gray-500">Gold Tier • 8,450 pts ready</p>
              </button>
            </div>
          </div>
        </motion.div>

        {/* Right Auth Card */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <GlassCard className="p-7 sm:p-8">
            {/* Mode switcher */}
            <div className="grid grid-cols-2 p-1 rounded-xl bg-white/[0.04] border border-white/10 mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                }}
                className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'login' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-400 hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                }}
                className={`py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                  mode === 'register' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30' : 'text-gray-400 hover:text-white'
                }`}
              >
                Create Member
              </button>
            </div>

            {errorMsg && (
              <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs leading-relaxed">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1.5">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3 text-gray-500" size={17} />
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        placeholder="Ayu Lestari"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-300 mb-1.5">Phone Number (for Pulsa / E-Wallet)</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3 text-gray-500" size={17} />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                        placeholder="081234567890"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3.5 top-3 text-gray-500" size={17} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    placeholder="admin@loyalty.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3.5 top-3 text-gray-500" size={17} />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-white/[0.04] border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                    placeholder="••••••••"
                    minLength={6}
                    required
                  />
                </div>
              </div>

              {mode === 'register' && (
                <p className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-xl px-3 py-2">
                  New members automatically receive <strong>+250 welcome points</strong> upon signup.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 py-3 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all shadow-[0_0_25px_rgba(99,102,241,0.35)] cursor-pointer disabled:opacity-60"
              >
                <span>{submitting ? 'Please wait...' : mode === 'login' ? 'Sign In to Workspace' : 'Create Account'}</span>
                <ArrowRight size={17} />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-white/10 flex items-center justify-between text-xs text-gray-500">
              <span>REST API v2.0 • JWT + Prisma</span>
              <a
                href={API_DOCS_URL}
                target="_blank"
                rel="noreferrer"
                className="text-indigo-400 hover:text-indigo-300 font-medium"
              >
                Open Swagger Docs →
              </a>
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </div>
  );
}
