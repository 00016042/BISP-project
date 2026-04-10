import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  RefreshControl, Alert, TextInput,
} from 'react-native';
import { getTransactions, deleteTransaction } from '../services/api';

const CATEGORY_COLORS = {
  Food: '#f59e0b', Transport: '#3b82f6', Rent: '#ef4444',
  Utilities: '#8b5cf6', Shopping: '#ec4899', Health: '#10b981',
  Entertainment: '#f97316', Education: '#06b6d4', Other: '#6b7280', Income: '#22c55e',
};

const CATEGORY_ICONS = {
  Food: '🍔', Transport: '🚗', Rent: '🏠', Utilities: '💡',
  Shopping: '🛍️', Health: '💊', Entertainment: '🎬', Education: '📚',
  Income: '💵', Other: '📌',
};

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function TransactionsScreen({ navigation }) {
  const [transactions, setTransactions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await getTransactions({ limit: 100 });
      setTransactions(data);
      setFiltered(data);
    } catch (e) {
      console.log('Transactions load error:', e.message);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(
      transactions.filter(
        (t) =>
          t.category.toLowerCase().includes(q) ||
          (t.description || '').toLowerCase().includes(q) ||
          String(t.amount).includes(q),
      ),
    );
  }, [search, transactions]);

  const handleDelete = (id) => {
    Alert.alert('Delete Transaction', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await deleteTransaction(id);
            load();
          } catch (e) {
            Alert.alert('Error', 'Could not delete transaction');
          }
        },
      },
    ]);
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.item}
      onLongPress={() => handleDelete(item.id)}
      activeOpacity={0.7}
    >
      <View style={[styles.iconBox, { backgroundColor: (CATEGORY_COLORS[item.category] || '#6b7280') + '22' }]}>
        <Text style={styles.icon}>{CATEGORY_ICONS[item.category] || '📌'}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.category}>{item.category}</Text>
        <Text style={styles.desc} numberOfLines={1}>{item.description || formatDate(item.date)}</Text>
        {item.source !== 'manual' && (
          <Text style={styles.source}>{item.source === 'llm' ? '🤖 AI' : item.source}</Text>
        )}
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, { color: item.type === 'income' ? '#22c55e' : '#ef4444' }]}>
          {item.type === 'income' ? '+' : '-'}${item.amount.toFixed(2)}
        </Text>
        <Text style={styles.date}>{formatDate(item.date)}</Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>Transactions</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate('Add', { onDone: load })}
        >
          <Text style={styles.addBtnText}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.search}
        placeholder="Search transactions..."
        placeholderTextColor="#64748b"
        value={search}
        onChangeText={setSearch}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor="#6366f1" />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No transactions found</Text>
            <Text style={styles.emptyHint}>Long-press a transaction to delete it</Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, marginTop: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  addBtn: { backgroundColor: '#6366f1', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  search: {
    backgroundColor: '#1e293b', borderRadius: 12, padding: 12,
    color: '#fff', fontSize: 15, marginBottom: 14, borderWidth: 1, borderColor: '#334155',
  },
  item: {
    backgroundColor: '#1e293b', borderRadius: 14, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 10, gap: 12,
  },
  iconBox: { width: 46, height: 46, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  icon: { fontSize: 22 },
  info: { flex: 1 },
  category: { color: '#fff', fontWeight: '600', fontSize: 15 },
  desc: { color: '#64748b', fontSize: 12, marginTop: 2 },
  source: { color: '#6366f1', fontSize: 11, marginTop: 2 },
  right: { alignItems: 'flex-end' },
  amount: { fontSize: 16, fontWeight: '700' },
  date: { color: '#64748b', fontSize: 11, marginTop: 2 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { color: '#94a3b8', fontSize: 16 },
  emptyHint: { color: '#475569', fontSize: 12, marginTop: 8 },
});
