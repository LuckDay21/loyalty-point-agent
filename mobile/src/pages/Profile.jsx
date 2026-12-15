import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Crown, LogOut, Save } from 'lucide-react-native';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../data/AuthContext';
import { api, formatNumber } from '../utils/api';

export default function ProfileScreen() {
  const { user, setUser, logout } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await api.patch('/auth/profile', { name: name.trim(), phone: phone.trim() });
      setUser({ ...user, ...updated });
      Alert.alert('Saved', 'Your profile details were updated.');
    } catch (e) {
      Alert.alert('Update Failed', e.message || 'Could not update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.title}>Account Profile</Text>

        <GlassCard style={{ marginBottom: 18 }}>
          <View style={styles.badgeRow}>
            <Crown color="#fbbf24" size={18} />
            <Text style={styles.tierTitle}>{user?.tier || 'BRONZE'} Member</Text>
          </View>
          <Text style={styles.statsLine}>
            Available: {formatNumber(user?.points)} pts • Lifetime: {formatNumber(user?.lifetimePoints)} pts
          </Text>
          {(user?.tierProgress?.perks || []).map((perk) => (
            <Text key={perk} style={styles.perkItem}>
              • {perk}
            </Text>
          ))}
        </GlassCard>

        <GlassCard style={{ marginBottom: 18 }}>
          <Text style={styles.cardHeading}>Personal Details</Text>
          <Text style={styles.label}>Email</Text>
          <TextInput style={[styles.input, { opacity: 0.5 }]} value={user?.email || ''} editable={false} />

          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} />

          <Text style={styles.label}>Phone / E-Wallet Number</Text>
          <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
            <Save color="#fff" size={16} />
            <Text style={styles.saveText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
          </TouchableOpacity>
        </GlassCard>

        <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
          <LogOut color="#fb7185" size={18} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090d' },
  scroll: { padding: 20, paddingBottom: 32 },
  title: { color: '#fff', fontSize: 24, fontWeight: '800', marginBottom: 18 },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  tierTitle: { color: '#fde68a', fontSize: 17, fontWeight: '800' },
  statsLine: { color: '#e2e8f0', fontSize: 13, fontWeight: '600', marginBottom: 10 },
  perkItem: { color: '#94a3b8', fontSize: 12, marginTop: 4 },
  cardHeading: { color: '#fff', fontSize: 16, fontWeight: '700', marginBottom: 10 },
  label: { color: '#cbd5e1', fontSize: 12, fontWeight: '600', marginTop: 10, marginBottom: 6 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: '#fff',
    fontSize: 14,
  },
  saveBtn: {
    marginTop: 18,
    backgroundColor: '#6366f1',
    paddingVertical: 13,
    borderRadius: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  logoutBtn: {
    paddingVertical: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(244,63,94,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.3)',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  logoutText: { color: '#fb7185', fontWeight: '700', fontSize: 14 },
});
