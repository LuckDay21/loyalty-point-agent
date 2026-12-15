import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Search, Gift, Lock, CheckCircle2, X } from 'lucide-react-native';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../data/AuthContext';
import { api, formatNumber, formatIdr } from '../utils/api';

const CATEGORIES = ['ALL', 'PULSA', 'DATA', 'VOUCHER', 'EWALLET'];
const TIER_ORDER = ['BRONZE', 'SILVER', 'GOLD', 'PLATINUM'];
const NEEDS_TARGET = new Set(['PULSA', 'DATA', 'EWALLET']);

export default function RewardsScreen({ route }) {
  const { user, setUser } = useAuth();
  const [category, setCategory] = useState(route?.params?.initialCategory || 'ALL');
  const [search, setSearch] = useState('');
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [selected, setSelected] = useState(null);
  const [targetNumber, setTargetNumber] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    if (route?.params?.initialCategory) {
      setCategory(route.params.initialCategory);
    }
  }, [route?.params?.initialCategory]);

  const loadRewards = useCallback(async () => {
    try {
      const qs = new URLSearchParams();
      if (category !== 'ALL') qs.set('type', category);
      if (search.trim()) qs.set('search', search.trim());
      const data = await api.get(`/rewards?${qs.toString()}`);
      setRewards(data || []);
    } catch (e) {
      Alert.alert('Error', e.message || 'Could not load rewards');
    } finally {
      setLoading(false);
    }
  }, [category, search]);

  useEffect(() => {
    const t = setTimeout(loadRewards, 180);
    return () => clearTimeout(t);
  }, [loadRewards]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadRewards();
    setRefreshing(false);
  };

  const openRedeem = (reward) => {
    setSelected(reward);
    setTargetNumber(user?.phone || '');
    setReceipt(null);
  };

  const confirmRedeem = async () => {
    if (!selected) return;
    if (NEEDS_TARGET.has(selected.type) && !targetNumber.trim()) {
      Alert.alert('Number Required', 'Please enter a destination phone or e-wallet number.');
      return;
    }

    setRedeeming(true);
    try {
      const data = await api.post('/transactions/redeem', {
        rewardId: selected.id,
        targetNumber: NEEDS_TARGET.has(selected.type) ? targetNumber.trim() : undefined,
      });
      setUser({ ...user, ...data.user });
      setReceipt(data.transaction);
      setRewards((prev) =>
        prev.map((r) => (r.id === selected.id ? { ...r, stock: Math.max(0, r.stock - 1) } : r))
      );
    } catch (e) {
      Alert.alert('Redemption Failed', e.message || 'Unable to redeem reward');
    } finally {
      setRedeeming(false);
    }
  };

  const userTierIdx = TIER_ORDER.indexOf(user?.tier || 'BRONZE');

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.topHeader}>
        <View>
          <Text style={styles.title}>Rewards Catalog</Text>
          <Text style={styles.balanceSub}>Balance: {formatNumber(user?.points)} pts ({user?.tier})</Text>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Search color="#64748b" size={16} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          placeholder="Search Pulsa, GoPay, Starbucks..."
          placeholderTextColor="#64748b"
        />
      </View>

      {/* Category Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.chip, category === cat && styles.chipActive]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Reward List */}
      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#818cf8" />}
      >
        {loading ? (
          <ActivityIndicator color="#818cf8" style={{ marginTop: 40 }} />
        ) : (
          rewards.map((reward) => {
            const tierLocked = userTierIdx < TIER_ORDER.indexOf(reward.minTier || 'BRONZE');
            const outOfStock = reward.stock <= 0;
            const canAfford = (user?.points || 0) >= reward.pointsCost;
            const disabled = tierLocked || outOfStock || !canAfford;

            return (
              <GlassCard key={reward.id} style={{ marginBottom: 14 }}>
                <View style={styles.badgeRow}>
                  <Text style={styles.typePill}>{reward.type}</Text>
                  {reward.minTier !== 'BRONZE' && <Text style={styles.tierPill}>{reward.minTier}+</Text>}
                </View>
                <Text style={styles.rewardTitle}>{reward.title}</Text>
                <Text style={styles.rewardDesc}>{reward.description}</Text>

                <View style={styles.footerRow}>
                  <View>
                    <Text style={styles.costText}>{formatNumber(reward.pointsCost)} pts</Text>
                    {reward.valueIdr > 0 && <Text style={styles.valText}>{formatIdr(reward.valueIdr)}</Text>}
                  </View>
                  <TouchableOpacity
                    style={[styles.redeemAction, disabled && styles.redeemDisabled]}
                    disabled={disabled}
                    onPress={() => openRedeem(reward)}
                  >
                    {tierLocked ? <Lock color="#64748b" size={14} /> : <Gift color={disabled ? '#64748b' : '#fff'} size={14} />}
                    <Text style={[styles.redeemActionText, disabled && { color: '#64748b' }]}>
                      {tierLocked
                        ? `${reward.minTier} Only`
                        : outOfStock
                        ? 'Sold Out'
                        : !canAfford
                        ? 'Need Pts'
                        : 'Redeem'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </GlassCard>
            );
          })
        )}
      </ScrollView>

      {/* Redeem / Receipt Modal */}
      <Modal visible={Boolean(selected)} transparent animationType="fade" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBox}>
            {receipt ? (
              <View style={{ alignItems: 'center' }}>
                <CheckCircle2 color="#34d399" size={44} />
                <Text style={styles.modalTitle}>Redemption Complete!</Text>
                <Text style={styles.modalSub}>{selected?.title}</Text>
                <View style={styles.codeBox}>
                  <Text style={styles.codeLabel}>VOUCHER CODE</Text>
                  <Text style={styles.codeValue} selectable>{receipt.voucherCode}</Text>
                </View>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => {
                    setSelected(null);
                    setReceipt(null);
                  }}
                >
                  <Text style={styles.primaryBtnText}>Done</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selected?.title}</Text>
                  <TouchableOpacity onPress={() => setSelected(null)}>
                    <X color="#94a3b8" size={20} />
                  </TouchableOpacity>
                </View>
                <Text style={styles.modalSub}>{selected?.description}</Text>

                {selected && NEEDS_TARGET.has(selected.type) && (
                  <View style={{ marginTop: 14 }}>
                    <Text style={styles.inputLabel}>Destination Phone / E-Wallet Number</Text>
                    <TextInput
                      style={styles.input}
                      value={targetNumber}
                      onChangeText={setTargetNumber}
                      placeholder="081234567890"
                      placeholderTextColor="#64748b"
                      keyboardType="phone-pad"
                    />
                  </View>
                )}

                <View style={styles.summaryBox}>
                  <Text style={styles.summaryRow}>Cost: -{formatNumber(selected?.pointsCost)} pts</Text>
                  <Text style={styles.summaryRow}>
                    Balance After: {formatNumber((user?.points || 0) - (selected?.pointsCost || 0))} pts
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.primaryBtn}
                  disabled={redeeming}
                  onPress={confirmRedeem}
                >
                  {redeeming ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text style={styles.primaryBtnText}>Confirm Redemption</Text>
                  )}
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090d' },
  topHeader: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  balanceSub: { color: '#818cf8', fontSize: 13, fontWeight: '600', marginTop: 2 },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 14,
    marginHorizontal: 20,
    paddingHorizontal: 14,
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 14 },
  chipsRow: { paddingHorizontal: 20, paddingVertical: 14, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  chipActive: { backgroundColor: '#6366f1', borderColor: '#6366f1' },
  chipText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: '#fff' },
  list: { paddingHorizontal: 20, paddingBottom: 30 },
  badgeRow: { flexDirection: 'row', gap: 8, marginBottom: 8 },
  typePill: {
    color: '#a5b4fc',
    backgroundColor: 'rgba(99,102,241,0.18)',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  tierPill: {
    color: '#fde68a',
    backgroundColor: 'rgba(251,191,36,0.18)',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  rewardTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  rewardDesc: { color: '#94a3b8', fontSize: 12, marginTop: 4, lineHeight: 18 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  costText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  valText: { color: '#64748b', fontSize: 11, marginTop: 2 },
  redeemAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#6366f1',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  redeemDisabled: { backgroundColor: 'rgba(255,255,255,0.06)' },
  redeemActionText: { color: '#fff', fontWeight: '700', fontSize: 12 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#13131d',
    borderRadius: 24,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: '#fff', fontSize: 18, fontWeight: '800', flex: 1, marginRight: 10, marginTop: 6 },
  modalSub: { color: '#94a3b8', fontSize: 13, marginTop: 6, lineHeight: 19 },
  inputLabel: { color: '#cbd5e1', fontSize: 12, fontWeight: '600', marginBottom: 6 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#fff',
    fontSize: 14,
  },
  summaryBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.04)',
    gap: 4,
  },
  summaryRow: { color: '#e2e8f0', fontSize: 13, fontWeight: '600' },
  codeBox: {
    width: '100%',
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: 'rgba(99,102,241,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.35)',
    alignItems: 'center',
  },
  codeLabel: { color: '#a5b4fc', fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  codeValue: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 6, letterSpacing: 1 },
  primaryBtn: {
    width: '100%',
    marginTop: 18,
    backgroundColor: '#6366f1',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
});
