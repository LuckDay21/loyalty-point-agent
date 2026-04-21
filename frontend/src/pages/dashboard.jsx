import React from 'react';
import Head from 'next/head';
import Sidebar from '@/components/Sidebar';
import GlassCard from '@/components/GlassCard';
import { 
  Users, 
  TrendingUp, 
  Wallet, 
  ArrowUpRight 
} from 'lucide-react';

export default function Dashboard() {
  const stats = [
    { title: 'Total Users', value: '1,284', change: '+12%', icon: <Users className="text-blue-400" /> },
    { title: 'Points Issued', value: '845,000', change: '+25%', icon: <ArrowUpRight className="text-green-400" /> },
    { title: 'Total Redemptions', value: '452', change: '+8%', icon: <TrendingUp className="text-purple-400" /> },
    { title: 'Revenue (Estim.)', value: '$12,400', change: '+15%', icon: <Wallet className="text-yellow-400" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white flex">
      <Head>
        <title>Dashboard | LoyaltyPoint Admin</title>
      </Head>

      <Sidebar />

      <main className="ml-72 flex-1 p-8">
        <header className="mb-10 flex justify-between items-center">
          <div>
            <h2 className="text-3xl font-bold text-white mb-1">Dashboard Overview</h2>
            <p className="text-gray-400">Welcome back, Admin. Here's what's happening today.</p>
          </div>
          <div className="flex space-x-4">
            <button className="px-4 py-2 glass-effect rounded-xl hover:bg-white/10 transition-all">
              Export CSV
            </button>
            <button className="px-4 py-2 bg-indigo-600 rounded-xl hover:bg-indigo-500 transition-all shadow-[0_0_20px_rgba(99,102,241,0.4)]">
              Refresh Data
            </button>
          </div>
        </header>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          {stats.map((stat, idx) => (
            <GlassCard key={idx} className="flex flex-col space-y-2">
              <div className="flex justify-between items-start">
                <div className="p-2 bg-white/5 rounded-lg">
                  {stat.icon}
                </div>
                <span className="text-xs font-medium text-green-400 bg-green-400/10 px-2 py-1 rounded-full">
                  {stat.change}
                </span>
              </div>
              <div>
                <p className="text-gray-400 text-sm">{stat.title}</p>
                <h3 className="text-2xl font-bold">{stat.value}</h3>
              </div>
            </GlassCard>
          ))}
        </div>

        {/* Content Tabs mock */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <GlassCard className="lg:col-span-2 min-h-[400px]">
            <h3 className="text-xl font-semibold mb-6">Recent Transactions</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="text-gray-400 border-b border-white/10 text-sm">
                    <th className="pb-4 font-medium">User</th>
                    <th className="pb-4 font-medium">Action</th>
                    <th className="pb-4 font-medium">Points</th>
                    <th className="pb-4 font-medium">Date</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <tr key={i} className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-all">
                      <td className="py-4 flex items-center space-x-3">
                        <div className="w-8 h-8 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold">
                          U{i}
                        </div>
                        <span>User_{i}</span>
                      </td>
                      <td className="py-4">Redeem Voucher</td>
                      <td className="py-4 text-red-400">-500 pts</td>
                      <td className="py-4 text-gray-500">2h ago</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>

          <GlassCard className="lg:col-span-1">
            <h3 className="text-xl font-semibold mb-6">Top Rewards</h3>
            <div className="space-y-6">
              {[
                { name: '$10 Amazon Voucher', redemptions: 124, trend: 15 },
                { name: '5GB Data Package', redemptions: 89, trend: 22 },
                { name: '$5 Starbucks Card', redemptions: 64, trend: -5 },
              ].map((reward, idx) => (
                <div key={idx} className="flex justify-between items-center group">
                  <div className="flex flex-col">
                    <span className="font-medium group-hover:text-indigo-400 transition-all">{reward.name}</span>
                    <span className="text-xs text-gray-500">{reward.redemptions} redemptions</span>
                  </div>
                  <span className={`text-sm ${reward.trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {reward.trend > 0 ? '+' : ''}{reward.trend}%
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </main>
    </div>
  );
}
