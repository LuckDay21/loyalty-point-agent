import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  LayoutDashboard,
  Users,
  Package,
  History,
  Settings,
  LogOut,
  Sparkles,
  ExternalLink,
  Gift,
  X,
} from 'lucide-react';
import { useAuthStore } from '@/data/store';
import { API_DOCS_URL } from '@/utils/api';

const Sidebar = ({ mobileOpen = false, onClose }) => {
  const router = useRouter();
  const { user, logout } = useAuthStore();

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
    { name: 'Members', icon: Users, path: '/users' },
    { name: 'Inventory', icon: Package, path: '/inventory' },
    { name: 'Transactions', icon: History, path: '/transactions' },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  const handleLogout = () => {
    logout();
    router.push('/');
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-[#101017]/95 lg:bg-white/[0.035] backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-2xl">
      <div className="flex items-center justify-between mb-8 px-1">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Sparkles size={18} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white leading-none">
              Loyalty<span className="gradient-text">Point</span>
            </h1>
            <p className="text-[11px] text-gray-400 mt-1">Admin Console</p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/10"
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1.5">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = router.pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              onClick={onClose}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 shadow-[0_0_20px_rgba(99,102,241,0.18)]'
                  : 'text-gray-400 border border-transparent hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon size={18} />
              <span>{item.name}</span>
            </Link>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/10 space-y-1.5">
          <Link
            href="/portal"
            onClick={onClose}
            className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-purple-300 hover:bg-purple-500/10 border border-transparent hover:border-purple-500/20 transition-all"
          >
            <Gift size={18} />
            <span>Customer Portal</span>
          </Link>
          <a
            href={API_DOCS_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-white/5 hover:text-white transition-all"
          >
            <span className="flex items-center gap-3">
              <ExternalLink size={16} />
              <span>API Docs (Swagger)</span>
            </span>
          </a>
        </div>
      </nav>

      {/* Signed-in admin chip */}
      <div className="mt-6 pt-4 border-t border-white/10">
        {user && (
          <div className="px-2.5 py-2 mb-2 rounded-xl bg-white/[0.03] border border-white/[0.06]">
            <p className="text-xs font-semibold text-white truncate">{user.name}</p>
            <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block fixed left-4 top-4 bottom-4 w-64 z-40">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <div className="relative w-72 max-w-[85vw] p-3 h-full z-10">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};

export default Sidebar;
