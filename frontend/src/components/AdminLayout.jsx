import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { Menu, Sparkles } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { useAuthStore } from '@/data/store';

export default function AdminLayout({ title, subtitle, actions, children }) {
  const router = useRouter();
  const { user, hydrated } = useAuthStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!hydrated) return;
    if (!user) {
      router.replace('/');
    } else if (user.role !== 'ADMIN') {
      router.replace('/portal');
    }
  }, [hydrated, user, router]);

  if (!hydrated || !user || user.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-[#09090d] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center animate-pulse">
            <Sparkles size={20} className="text-indigo-400" />
          </div>
          <p className="text-sm text-gray-400">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#09090d] text-white relative">
      <Head>
        <title>{title ? `${title} | LoyaltyPoint Admin` : 'LoyaltyPoint Admin'}</title>
      </Head>

      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-24 w-96 h-96 rounded-full bg-indigo-600/12 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 w-80 h-80 rounded-full bg-purple-600/10 blur-[120px]" />
      </div>

      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />

      <main className="lg:pl-72 relative z-10 min-h-screen">
        {/* Mobile top header */}
        <div className="lg:hidden sticky top-0 z-30 bg-[#09090d]/85 backdrop-blur-xl border-b border-white/10 px-4 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl bg-white/5 border border-white/10 text-gray-300"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <span className="font-bold text-sm tracking-tight">
            Loyalty<span className="gradient-text">Point</span> Admin
          </span>
          <div className="w-9" />
        </div>

        <div className="p-5 sm:p-8 max-w-[1440px] mx-auto">
          {(title || actions) && (
            <header className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">{title}</h2>
                {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
            </header>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
