import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView } from 'react-native';
import { Wallet, Bell, History, ArrowRightRight, Smartphone, Wifi, Ticket } from 'lucide-react-native';
import GlassCard from '../components/GlassCard';
import { LinearGradient } from 'expo-linear-gradient';

export default function Home() {
  const categories = [
    { name: 'Pulsa', icon: <Smartphone color="#6366f1" size={24} /> },
    { name: 'Data', icon: <Wifi color="#a855f7" size={24} /> },
    { name: 'Voucher', icon: <Ticket color="#ec4899" size={24} /> },
  ];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.welcome}>Hello, John Doe 👋</Text>
            <Text style={styles.subtitle}>Ready to redeem rewards?</Text>
          </View>
          <TouchableOpacity style={styles.iconButton}>
            <Bell color="#fff" size={20} />
          </TouchableOpacity>
        </View>

        {/* Balance Card */}
        <View style={{ marginBottom: 25 }}>
          <LinearGradient
            colors={['#6366f1', '#a855f7']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.balanceCard}
          >
            <View style={styles.cardHeader}>
              <View style={styles.row}>
                <Wallet color="white" size={16} />
                <Text style={styles.cardTitle}>Current Balance</Text>
              </View>
              <History color="white" size={18} />
            </View>
            <Text style={styles.pointValue}>12,450</Text>
            <Text style={styles.pointLabel}>Points Available</Text>
            
            <TouchableOpacity style={styles.redeemBtn}>
              <Text style={styles.redeemText}>Redeem Now</Text>
              <ArrowRightRight color="#6366f1" size={16} />
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Categories */}
        <Text style={styles.sectionTitle}>Quick Rewards</Text>
        <View style={styles.categoryRow}>
          {categories.map((cat, idx) => (
            <TouchableOpacity key={idx} style={styles.categoryItem}>
              <View style={styles.catIconBox}>
                {cat.icon}
              </View>
              <Text style={styles.catName}>{cat.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity */}
        <View style={styles.recentHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        {[1, 2, 3].map((i) => (
          <GlassCard key={i} style={{ marginBottom: 12 }}>
            <View style={styles.rowBetween}>
              <View style={styles.historyInfo}>
                <Text style={styles.historyTitle}>Amazon Gift Card $10</Text>
                <Text style={styles.historyDate}>21 April 2026 • 09:45</Text>
              </View>
              <Text style={styles.historyPoints}>-500 pts</Text>
            </View>
          </GlassCard>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0c',
  },
  scroll: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30,
  },
  welcome: {
    color: '#fff',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 14,
  },
  iconButton: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  balanceCard: {
    borderRadius: 24,
    padding: 24,
    elevation: 10,
    shadowColor: '#6366f1',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    color: '#fff',
    marginLeft: 8,
    fontSize: 12,
    fontWeight: '600',
    opacity: 0.8,
  },
  pointValue: {
    color: '#fff',
    fontSize: 36,
    fontWeight: '800',
  },
  pointLabel: {
    color: '#fff',
    fontSize: 14,
    opacity: 0.7,
    marginBottom: 20,
  },
  redeemBtn: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  redeemText: {
    color: '#6366f1',
    fontWeight: '700',
    marginRight: 8,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 15,
  },
  categoryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  categoryItem: {
    alignItems: 'center',
    flex: 1,
  },
  catIconBox: {
    width: 60,
    height: 60,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 8,
  },
  catName: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  seeAll: {
    color: '#6366f1',
    fontWeight: '600',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
  historyDate: {
    color: '#64748b',
    fontSize: 12,
    marginTop: 4,
  },
  historyPoints: {
    color: '#ef4444',
    fontWeight: '700',
    fontSize: 14,
  },
});
