import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Dimensions,
} from 'react-native';
import { getMonthlySummary, getSpendingTrend, getAlerts } from '../services/api';
import { useAuth } from '../context/AuthContext';

const { width } = Dimensions.get('window');

const CATEGORY_COLORS = {
  Food: '#f59e0b', Transport: '#3b82f6', Rent: '#ef4444',
  Utilities: '#8b5cf6', Shopping: '#ec4899', Health: '#10b981',
  Entertainment: '#f97316', Education: '#06b6d4', Other: '#6b7280', Income: '#22c55e',
};

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

// Pure RN bar chart — no SVG needed
function BarChart({ data }) {
  if (!data || data.length === 0) return null;
  const maxVal = Math.max(...data.map(d => Math.max(d.income, d.expense)), 1);
  const barW = (width - 64) / data.length / 2 - 4;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 2, paddingTop: 8 }}>
      {data.map((d, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 100 }}>
            <View style={{
              width: barW, height: Math.max((d.income / maxVal) * 100, 2),
              backgroundColor: '#22c55e', borderRadius: 3,
            }} />
            <View style={{
              width: barW, height: Math.max((d.expense / maxVal) * 100, 2),
              backgroundColor: '#ef4444', borderRadius: 3,
            }} />
          </View>
          <Text style={{ color: '#475569', fontSize: 9 }}>{MONTHS[d.month - 1]}</Text>
        </View>
      ))}
    </View>
  );
}

// Legend for bar chart
function ChartLegend() {
  return (
    <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#22c55e' }} />
        <Text style={{ color: '#94a3b8', fontSize: 12 }}>Income</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#ef4444' }} />
        <Text style={{ color: '#94a3b8', fontSize: 12 }}>Expenses</Text>
      </View>
    </View>
  );
}

export default function DashboardScreen({ navigation }) {
  const { user, signOut } = useAuth();
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const now = new Date();
      const [s, t, a] = await Promise.all([
        getMonthlySummary(now.getMonth() + 1, now.getFullYear()),
        getSpendingTrend(6),
        getAlerts(),
      ]);
      setSummary(s.data);
      setTrend(t.data);
      setAlerts(a.data.filter(al => !al.is_read));
    } catch (e) {
      console.log('Dashboard load error:', e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const onRefresh = () => { setRefreshing(true); load(); };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#6366f1" /></View>;
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#6366f1" />}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]} 👋</Text>
          <Text style={styles.month}>{MONTHS[new Date().getMonth()]} {new Date().getFullYear()}</Text>
        </View>
        <TouchableOpacity onPress={signOut} style={styles.signOutBtn}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      {/* Alerts */}
      {alerts.length > 0 && (
        <View style={styles.alertBox}>
          <Text style={styles.alertIcon}>⚠️</Text>
          <Text style={styles.alertText} numberOfLines={3}>{alerts[0].message}</Text>
        </View>
      )}

      {/* Summary Cards */}
      <View style={styles.cardsRow}>
        <View style={[styles.card, { backgroundColor: '#064e3b' }]}>
          <Text style={styles.cardLabel}>Income</Text>
          <Text style={styles.cardAmount}>${summary?.total_income?.toFixed(0) || '0'}</Text>
        </View>
        <View style={[styles.card, { backgroundColor: '#7f1d1d' }]}>
          <Text style={styles.cardLabel}>Expenses</Text>
          <Text style={styles.cardAmount}>${summary?.total_expense?.toFixed(0) || '0'}</Text>
        </View>
        <View style={[styles.card, { backgroundColor: '#1e3a5f' }]}>
          <Text style={styles.cardLabel}>Savings</Text>
          <Text style={[styles.cardAmount, { color: (summary?.savings || 0) >= 0 ? '#4ade80' : '#f87171' }]}>
            ${Math.abs(summary?.savings || 0).toFixed(0)}
          </Text>
        </View>
      </View>

      {/* 6-Month Bar Chart */}
      {trend.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>6-Month Trend</Text>
          <BarChart data={trend} />
          <ChartLegend />
        </View>
      )}

      {/* Category breakdown */}
      {summary?.categories?.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Spending by Category</Text>
          {summary.categories.map((c) => (
            <View key={c.category} style={styles.catRow}>
              <View style={[styles.catDot, { backgroundColor: CATEGORY_COLORS[c.category] || '#6b7280' }]} />
              <Text style={styles.catName}>{c.category}</Text>
              <View style={styles.catBarBg}>
                <View style={[styles.catBarFill, {
                  width: `${c.percentage}%`,
                  backgroundColor: CATEGORY_COLORS[c.category] || '#6b7280',
                }]} />
              </View>
              <Text style={styles.catPct}>{c.percentage}%</Text>
              <Text style={styles.catAmount}>${c.total.toFixed(0)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Empty state */}
      {!summary?.categories?.length && (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>No transactions yet this month.</Text>
          <TouchableOpacity style={styles.addBtn} onPress={() => navigation.navigate('Add')}>
            <Text style={styles.addBtnText}>+ Add Transaction</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={{ height: 32 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0f172a' },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, marginTop: 8 },
  greeting: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  month: { fontSize: 14, color: '#94a3b8', marginTop: 2 },
  signOutBtn: { padding: 8 },
  signOutText: { color: '#ef4444', fontSize: 13 },
  alertBox: {
    backgroundColor: '#451a03', borderRadius: 12, padding: 14,
    marginBottom: 16, flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    borderLeftWidth: 3, borderLeftColor: '#f97316',
  },
  alertIcon: { fontSize: 16 },
  alertText: { color: '#fed7aa', fontSize: 13, flex: 1, lineHeight: 18 },
  cardsRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  card: { flex: 1, borderRadius: 12, padding: 14 },
  cardLabel: { fontSize: 10, color: '#94a3b8', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardAmount: { fontSize: 18, fontWeight: 'bold', color: '#fff' },
  section: { backgroundColor: '#1e293b', borderRadius: 16, padding: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#fff', marginBottom: 8 },
  catRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12, gap: 8 },
  catDot: { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  catName: { color: '#94a3b8', fontSize: 12, width: 80 },
  catBarBg: { flex: 1, height: 6, backgroundColor: '#334155', borderRadius: 3, overflow: 'hidden' },
  catBarFill: { height: 6, borderRadius: 3 },
  catPct: { color: '#64748b', fontSize: 11, width: 34, textAlign: 'right' },
  catAmount: { color: '#fff', fontSize: 12, fontWeight: '600', width: 44, textAlign: 'right' },
  emptyState: { alignItems: 'center', paddingVertical: 40 },
  emptyText: { color: '#94a3b8', fontSize: 16, marginBottom: 16 },
  addBtn: { backgroundColor: '#6366f1', borderRadius: 12, paddingVertical: 12, paddingHorizontal: 24 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
});
