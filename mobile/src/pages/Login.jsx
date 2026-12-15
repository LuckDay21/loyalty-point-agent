import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Sparkles, ArrowRight, Zap } from 'lucide-react-native';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../data/AuthContext';

export default function LoginScreen() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({ name: name.trim(), email: email.trim(), password, phone: phone.trim() });
      }
    } catch (e) {
      setError(e.message || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoCustomer = async () => {
    setError('');
    setLoading(true);
    try {
      await login('customer@loyalty.com', 'customer123');
    } catch (e) {
      setError(e.message || 'Could not connect to API server');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandHeader}>
            <LinearGradient colors={['#6366f1', '#a855f7']} style={styles.logoBox}>
              <Sparkles color="#fff" size={26} />
            </LinearGradient>
            <Text style={styles.brandTitle}>LoyaltyPoint</Text>
            <Text style={styles.brandSubtitle}>Earn points &amp; redeem instant rewards</Text>
          </View>

          <GlassCard>
            <View style={styles.tabRow}>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'login' && styles.tabBtnActive]}
                onPress={() => {
                  setMode('login');
                  setError('');
                }}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabBtn, mode === 'register' && styles.tabBtnActive]}
                onPress={() => {
                  setMode('register');
                  setError('');
                }}
              >
                <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>Register</Text>
              </TouchableOpacity>
            </View>

            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            {mode === 'register' && (
              <>
                <Text style={styles.label}>Full Name</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder="Raka Pratama"
                  placeholderTextColor="#64748b"
                />

                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="081234567890"
                  placeholderTextColor="#64748b"
                  keyboardType="phone-pad"
                />
              </>
            )}

            <Text style={styles.label}>Email Address</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="customer@loyalty.com"
              placeholderTextColor="#64748b"
              autoCapitalize="none"
              keyboardType="email-address"
            />

            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor="#64748b"
              secureTextEntry
            />

            <TouchableOpacity
              style={styles.submitBtn}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              <LinearGradient colors={['#6366f1', '#9333ea']} style={styles.submitGradient}>
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <>
                    <Text style={styles.submitText}>
                      {mode === 'login' ? 'Sign In' : 'Create Account (+250 pts)'}
                    </Text>
                    <ArrowRight color="#fff" size={18} />
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </GlassCard>

          <TouchableOpacity
            style={styles.demoBtn}
            onPress={handleDemoCustomer}
            disabled={loading}
            activeOpacity={0.8}
          >
            <Zap color="#f59e0b" size={16} />
            <Text style={styles.demoBtnText}>1-Tap Demo Customer (Gold Tier)</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#09090d' },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandHeader: { alignItems: 'center', marginBottom: 28 },
  logoBox: {
    width: 58,
    height: 58,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  brandTitle: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  brandSubtitle: { color: '#94a3b8', fontSize: 14, marginTop: 4 },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 14,
    padding: 4,
    marginBottom: 18,
  },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: 'center' },
  tabBtnActive: { backgroundColor: '#6366f1' },
  tabText: { color: '#94a3b8', fontWeight: '600', fontSize: 13 },
  tabTextActive: { color: '#fff' },
  errorBox: {
    backgroundColor: 'rgba(244,63,94,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(244,63,94,0.35)',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: '#fda4af', fontSize: 12 },
  label: { color: '#cbd5e1', fontSize: 12, fontWeight: '600', marginBottom: 6, marginTop: 8 },
  input: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#fff',
    fontSize: 14,
    marginBottom: 6,
  },
  submitBtn: { marginTop: 18, borderRadius: 14, overflow: 'hidden' },
  submitGradient: {
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  demoBtn: {
    marginTop: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: 'rgba(99,102,241,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(99,102,241,0.35)',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  demoBtnText: { color: '#c7d2fe', fontWeight: '700', fontSize: 13 },
});
