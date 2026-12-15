import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Wallet,
  Crown,
  ArrowRightRight,
  Smartphone,
  Wifi,
  Ticket,
  CreditCard,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react-native';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../data/AuthContext';
import { api, formatNumber, formatDate } from '../utils/api';

const TIER_GRADIENTS = {
  BRONZE: ['#78350f', '#451a03'],
  SILVER: ['#475569', '#1e293b'],
  GOLD: ['#d97706', '#78350f'],
  PLATINUM: ['#6366f1', '#7c3aed'],
};

export default function HomeScreen({ navigation }) {
  const { user, refreshUser } = useAuth();
  const [recentTx, setRecentTx] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [, tx] = await Promise.all([refreshUser(), api.get('/transactions?limit=5')]);
      setRecentTx(tx || []);
    } catch {
      // ignore offline preview errors
    }
  }, [refreshUser]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const categories = [
    { key: 'PULSA', name: 'Pulsa', icon: <Smartphone color="#38bdf8" size={22} /> },
    { key: 'DATA', name: 'Data', icon: <Wifi color="#a855f7" size={22} /> },
    { key: 'VOUCHER', name: 'Voucher', icon: <Ticket color="#ec4899" size={22} /> },
    { key: 'EWALLET', name: 'E-Wallet', icon: <CreditCard color="#10b981" size={22} /> },
  ];

  const tier = user?.tier || 'BRONZE';
  const progress = user?.tierProgress || { progressPercent: 0, pointsToNext: 0, nextTier: null, multiplier: 1 };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#818cf8" />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcome}>Hello, {user?.name?.split(' ')[0] || 'Member'}</Text>
            <Text style={styles.subtitle}>Ready to redeem your points?</Text>
          </View>
          <View style={styles.tierChip}>
            <Crown color="#fbbf24" size={14} />
            <Text style={styles.tierChipText}>{tier}</Text>
          </View>
        </View>

        {/* Membership Balance Card */}
        <View style={{ marginBottom: 24 }}>
          <LinearGradient
            colors={TIER_GRADIENTS[tier] || TIER_GRADIENTS.PLATINUM}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.balanceCard}
          >
            <View style={styles.cardHeader}>
              <View style={styles.row}>
                <Wallet color="white" size={16} />
                <Text style={styles.cardTitle}>Available Balance</Text>
              </View>
              <Text style={styles.multiplierText}>{progress.multiplier}x rate</Text>
            </View>

            <Text style={styles.pointValue}>{formatNumber(user?.points)}</Text>
            <Text style={styles.pointLabel}>
              Lifetime earned: {formatNumber(user?.lifetimePoints)} pts
            </Text>

            {/* Tier Progress */}
            <View style={styles.progressWrap}>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progress.progressPercent}%` }]} />
              </View>
              <Text style={styles.progressCaption}>
                {progress.nextTier
                  ? `${formatNumber(progress.pointsToNext)} pts to ${progress.nextTier}`
                  : 'Maximum VIP Tier Reached'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.redeemBtn}
              onPress={() => navigation.navigate('Rewards', { initialCategory: 'ALL' })}
            >
              <Text style={styles.redeemText}>Explore Rewards</Text>
              <ArrowRightRight color="#4f46e5" size={16} />
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Quick Categories */}
        <Text style={styles.sectionTitle}>Quick Rewards</Text>
        <View style={styles.categoryRow}>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat.key}
              style={styles.categoryItem}
              onPress={() => navigation.navigate('Rewards', { initialCategory: cat.key })}
            >
              <View style={styles.catIconBox}>{cat.icon}</View>
              <Text style={styles.catName}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity onPress={() => navigation.navigate('History')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {recentTx.length === 0 ? (
          <GlassCard>
            <Text style={styles.emptyText}>No transactions yet. Start redeeming rewards!</Text>
          </GlassCard>
        ) : (
          recentTx.map((tx) => {
            const isEarn = tx.amount >= 0;
            return (
              <GlassCard key={tx.id} style={{ marginBottom: 12 }}>
                <View style={styles.rowBetween}>
                  <View style={styles.txLeft}>
                    <View
                      style={[
                        styles.txIcon,
                        { backgroundColor: isEarn ? 'rgba(16,185,129,0.16)' : 'rgba(244,63,94,0.16)' },
                      ]}
                    >
                      {isEarn ? (
                        <ArrowUpRight color="#34d399" size={16} />
                      ) : (
                        <ArrowDownRight color="#fb7185" size={16} />
                      )}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyTitle} numberOfLines={1}>
                        {tx.reward?.title || tx.note || tx.type}
                      </Text>
                      <Text style={styles.historyDate}>{formatDate(tx.createdAt)}</Text>
                      {tx.voucherCode ? <Text style={styles.voucherTag}>{tx.voucherCode}</Text> : null}
                    </View>
                  </View>
                  <Text style={[styles.historyPoints, { color: isEarn ? '#34d399' : '#fb7185' }]}>
                    {isEarn ? `+${formatNumber(tx.amount)}` : formatNumber(tx.amount)} pts
                  </Text>
                </View>
              </GlassCard>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090d' },
  scroll: { padding: 20, paddingBottom: 32 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  welcome: { color: '#fff', fontSize: 24, fontWeight: '800' },
  subtitle: { color: '#94a3b8', fontSize: 13, marginTop: 2 },
  tierChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(251,191,36,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.35)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  tierChipText: { color: '#fde68a', fontWeight: '700', fontSize: 12 },
  balanceCard: {
    borderRadius: 24,
    padding: 22,
    elevation: 10,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  cardTitle: { color: '#fff', marginLeft: 8, fontSize: 12, fontWeight: '600', opacity: 0.85 },
  multiplierText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
    backgroundColor: 'rgba(0,0,0,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  pointValue: { color: '#fff', fontSize: 38, fontWeight: '900', letterSpacing: -0.5 },
  pointLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginBottom: 14 },
  progressWrap: { marginBottom: 18 },
  progressTrack: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.28)',
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: { height: '100%', backgroundColor: '#fff', borderRadius: 999 },
  progressCaption: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' },
  redeemBtn: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  redeemText: { color: '#4f46e5', fontWeight: '700', marginRight: 8, fontSize: 13 },
  sectionTitle: { color: '#fff', fontSize: 18, fontWeight: '700', marginBottom: 14 },
  categoryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 26 },
  categoryItem: { alignItems: 'center', flex: 1 },
  catIconBox: {
    width: 58,
    height: 58,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 8,
  },
  catName: { color: '#cbd5e1', fontSize: 12, fontWeight: '600' },
  recentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  seeAll: { color: '#818cf8', fontWeight: '600', fontSize: 13 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  txLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 12 },
  txIcon: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  historyTitle: { color: '#fff', fontWeight: '600', fontSize: 14 },
  historyDate: { color: '#64748b', fontSize: 11, marginTop: 2 },
  voucherTag: { color: '#a5b4fc', fontSize: 11, fontWeight: '700', marginTop: 3 },
  historyPoints: { fontWeight: '700', fontSize: 13 },
  emptyText: { color: '#94a3b8', textAlign: 'center', fontSize: 13 },
});
