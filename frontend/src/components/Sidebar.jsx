import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  History, 
  Settings, 
  LogOut 
} from 'lucide-react';
import { motion } from 'framer-motion';

const Sidebar = () => {
  const router = useRouter();

  const menuItems = [
    { name: 'Dashboard', icon: <LayoutDashboard size={20} />, path: '/dashboard' },
    { name: 'Users', icon: <Users size={20} />, path: '/users' },
    { name: 'Inventory', icon: <Package size={20} />, path: '/inventory' },
    { name: 'Transactions', icon: <History size={20} />, path: '/transactions' },
    { name: 'Settings', icon: <Settings size={20} />, path: '/settings' },
  ];

  return (
    <motion.div 
      initial={{ x: -100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="fixed left-0 top-0 h-full w-64 glass-effect m-4 rounded-3xl p-6 flex flex-col z-50"
    >
      <div className="mb-10 px-2">
        <h1 className="text-2xl font-bold gradient-text">LoyaltyPoint</h1>
        <p className="text-xs text-gray-400">Admin Console</p>
      </div>

      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => (
          <Link key={item.name} href={item.path}>
            <div className={`
              flex items-center space-x-3 p-3 rounded-xl transition-all duration-300
              ${router.pathname === item.path 
                ? 'bg-indigo-600/20 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.3)]' 
                : 'text-gray-400 hover:bg-white/5 hover:text-white'}
            `}>
              {item.icon}
              <span className="font-medium">{item.name}</span>
            </div>
          </Link>
        ))}
      </nav>

      <button className="mt-auto flex items-center space-x-3 p-3 text-red-400 hover:bg-red-500/10 rounded-xl transition-all">
        <LogOut size={20} />
        <span className="font-medium">Logout</span>
      </button>
    </motion.div>
  );
};

export default Sidebar;
