import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowUpRight, Ticket } from 'lucide-react-native';
import GlassCard from '../components/GlassCard';
import { api, formatNumber, formatDate } from '../utils/api';

export default function HistoryScreen() {
  const [filter, setFilter] = useState('ALL');
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadHistory = useCallback(async () => {
    try {
      const qs = filter !== 'ALL' ? `?type=${filter}` : '';
      const data = await api.get(`/transactions${qs}`);
      setTransactions(data || []);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadHistory();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Vouchers &amp; History</Text>
        <Text style={styles.subtitle}>Tap and hold any voucher code to copy</Text>
      </View>

      <View style={styles.filterRow}>
        {['ALL', 'EARN', 'SPEND'].map((t) => (
          <TouchableOpacity
            key={t}
            style={[styles.filterBtn, filter === t && styles.filterBtnActive]}
            onPress={() => setFilter(t)}
          >
            <Text style={[styles.filterText, filter === t && styles.filterTextActive]}>
              {t === 'ALL' ? 'All' : t === 'EARN' ? 'Earned' : 'Redeemed'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#818cf8" />}
      >
        {loading ? (
          <ActivityIndicator color="#818cf8" style={{ marginTop: 40 }} />
        ) : transactions.length === 0 ? (
          <GlassCard>
            <Text style={styles.empty}>No transactions found.</Text>
          </GlassCard>
        ) : (
          transactions.map((tx) => {
            const isEarn = tx.amount >= 0;
            return (
              <GlassCard key={tx.id} style={{ marginBottom: 12 }}>
                <View style={styles.row}>
                  <View
                    style={[
                      styles.iconBox,
                      { backgroundColor: isEarn ? 'rgba(16,185,129,0.16)' : 'rgba(99,102,241,0.18)' },
                    ]}
                  >
                    {isEarn ? <ArrowUpRight color="#34d399" size={18} /> : <Ticket color="#a5b4fc" size={18} />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.txTitle}>{tx.reward?.title || tx.note || tx.type}</Text>
                    <Text style={styles.txDate}>{formatDate(tx.createdAt)}</Text>
                    {tx.targetNumber ? <Text style={styles.txMeta}>Target: {tx.targetNumber}</Text> : null}
                    {tx.voucherCode ? (
                      <Text style={styles.voucherCode} selectable>
                        {tx.voucherCode}
                      </Text>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.amount, { color: isEarn ? '#34d399' : '#fb7185' }]}>
                      {isEarn ? `+${formatNumber(tx.amount)}` : formatNumber(tx.amount)} pts
                    </Text>
                    <Text style={styles.balanceAfter}>Bal: {formatNumber(tx.balanceAfter)}</Text>
                  </View>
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
  header: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800' },
  subtitle: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 20, gap: 8, marginBottom: 14 },
  filterBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
  },
  filterBtnActive: { backgroundColor: '#6366f1' },
  filterText: { color: '#94a3b8', fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: '#fff' },
  list: { paddingHorizontal: 20, paddingBottom: 30 },
  empty: { color: '#94a3b8', textAlign: 'center', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  txTitle: { color: '#fff', fontSize: 14, fontWeight: '700' },
  txDate: { color: '#64748b', fontSize: 11, marginTop: 3 },
  txMeta: { color: '#94a3b8', fontSize: 11, marginTop: 3 },
  voucherCode: {
    marginTop: 6,
    color: '#c7d2fe',
    backgroundColor: 'rgba(99,102,241,0.2)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '700',
    overflow: 'hidden',
  },
  amount: { fontWeight: '800', fontSize: 14 },
  balanceAfter: { color: '#64748b', fontSize: 11, marginTop: 4 },
});
