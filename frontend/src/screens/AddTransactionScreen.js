import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { createTransaction, getCards } from '../services/api';

const CATEGORIES = [
  { name: 'Food', icon: '🍔' },
  { name: 'Transport', icon: '🚗' },
  { name: 'Rent', icon: '🏠' },
  { name: 'Utilities', icon: '💡' },
  { name: 'Shopping', icon: '🛍️' },
  { name: 'Health', icon: '💊' },
  { name: 'Entertainment', icon: '🎬' },
  { name: 'Education', icon: '📚' },
  { name: 'Savings', icon: '🏦' },
  { name: 'Income', icon: '💵' },
  { name: 'Other', icon: '📌' },
];

export default function AddTransactionScreen({ navigation, route }) {
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [cards, setCards] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);

  useEffect(() => {
    getCards()
      .then(({ data }) => setCards(data))
      .catch(() => {});
  }, []);

  const handleSubmit = async () => {
    if (!amount || !category) return Alert.alert('Error', 'Amount and category are required');
    const parsed = parseFloat(amount);
    if (isNaN(parsed) || parsed <= 0) return Alert.alert('Error', 'Enter a valid amount');

    setLoading(true);
    try {
      await createTransaction({
        amount: parsed,
        type,
        category,
        description,
        card_id: selectedCard,
      });
      route.params?.onDone?.();
      navigation.goBack();
    } catch (e) {
      Alert.alert('Error', 'Could not save transaction');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Add Transaction</Text>

        {/* Type Toggle */}
        <View style={styles.typeRow}>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive]}
            onPress={() => setType('expense')}
          >
            <Text style={[styles.typeBtnText, type === 'expense' && styles.typeBtnActiveText]}>Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeBtn, type === 'income' && styles.typeBtnActiveGreen]}
            onPress={() => setType('income')}
          >
            <Text style={[styles.typeBtnText, type === 'income' && styles.typeBtnActiveText]}>Income</Text>
          </TouchableOpacity>
        </View>

        {/* Amount */}
        <View style={styles.amountBox}>
          <Text style={styles.currency}>$</Text>
          <TextInput
            style={styles.amountInput}
            placeholder="0.00"
            placeholderTextColor="#475569"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
        </View>

        {/* Description */}
        <TextInput
          style={styles.input}
          placeholder="Description (optional)"
          placeholderTextColor="#64748b"
          value={description}
          onChangeText={setDescription}
        />

        {/* Card Selector — shown only for expenses */}
        {type === 'expense' && (
          <>
            <Text style={styles.label}>Card Used</Text>
            {cards.length === 0 ? (
              <View style={styles.noCardBox}>
                <Text style={styles.noCardText}>💳 No cards linked yet — go to Cards tab to add one</Text>
              </View>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll}>
                {/* No card option */}
                <TouchableOpacity
                  style={[styles.cardChip, selectedCard === null && styles.cardChipActive]}
                  onPress={() => setSelectedCard(null)}
                >
                  <Text style={[styles.cardChipText, selectedCard === null && styles.cardChipTextActive]}>
                    No Card
                  </Text>
                </TouchableOpacity>

                {cards.map((card) => (
                  <TouchableOpacity
                    key={card.id}
                    style={[styles.cardChip, selectedCard === card.id && styles.cardChipActive]}
                    onPress={() => setSelectedCard(card.id)}
                  >
                    <Text style={[styles.cardChipText, selectedCard === card.id && styles.cardChipTextActive]}>
                      💳 {card.name}
                    </Text>
                    <Text style={[styles.cardChipSub, selectedCard === card.id && styles.cardChipSubActive]}>
                      ••{card.last_four} · {card.card_type.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            )}
          </>
        )}

        {/* Category Grid */}
        <Text style={styles.label}>Category</Text>
        <View style={styles.catGrid}>
          {CATEGORIES.map((c) => (
            <TouchableOpacity
              key={c.name}
              style={[styles.catBtn, category === c.name && styles.catBtnActive]}
              onPress={() => setCategory(c.name)}
            >
              <Text style={styles.catIcon}>{c.icon}</Text>
              <Text style={[styles.catLabel, category === c.name && styles.catLabelActive]}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          style={[styles.submitBtn, (!amount || !category) && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading || !amount || !category}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Save Transaction</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 24, marginTop: 8 },
  typeRow: { flexDirection: 'row', gap: 12, marginBottom: 24 },
  typeBtn: {
    flex: 1, padding: 14, borderRadius: 12, alignItems: 'center',
    backgroundColor: '#1e293b', borderWidth: 1, borderColor: '#334155',
  },
  typeBtnActive: { backgroundColor: '#ef44441a', borderColor: '#ef4444' },
  typeBtnActiveGreen: { backgroundColor: '#22c55e1a', borderColor: '#22c55e' },
  typeBtnText: { color: '#64748b', fontWeight: '600', fontSize: 15 },
  typeBtnActiveText: { color: '#fff' },
  amountBox: {
    backgroundColor: '#1e293b', borderRadius: 16, padding: 20,
    flexDirection: 'row', alignItems: 'center', marginBottom: 16, borderWidth: 1, borderColor: '#334155',
  },
  currency: { fontSize: 32, color: '#6366f1', marginRight: 8, fontWeight: 'bold' },
  amountInput: { fontSize: 40, color: '#fff', fontWeight: 'bold', flex: 1 },
  input: {
    backgroundColor: '#1e293b', borderRadius: 12, padding: 14,
    color: '#fff', fontSize: 15, marginBottom: 20, borderWidth: 1, borderColor: '#334155',
  },
  label: { color: '#94a3b8', fontSize: 13, fontWeight: '600', marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  noCardBox: {
    backgroundColor: '#1e293b', borderRadius: 12, padding: 14,
    marginBottom: 20, borderWidth: 1, borderColor: '#334155', borderStyle: 'dashed',
  },
  noCardText: { color: '#475569', fontSize: 13 },
  cardScroll: { marginBottom: 20 },
  cardChip: {
    backgroundColor: '#1e293b', borderRadius: 12, paddingVertical: 10, paddingHorizontal: 14,
    marginRight: 10, borderWidth: 1, borderColor: '#334155', minWidth: 110,
  },
  cardChipActive: { backgroundColor: '#6366f11a', borderColor: '#6366f1' },
  cardChipText: { color: '#94a3b8', fontSize: 13, fontWeight: '600' },
  cardChipTextActive: { color: '#6366f1' },
  cardChipSub: { color: '#475569', fontSize: 11, marginTop: 3 },
  cardChipSubActive: { color: '#818cf8' },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 28 },
  catBtn: {
    backgroundColor: '#1e293b', borderRadius: 12, padding: 12, alignItems: 'center',
    width: '28%', borderWidth: 1, borderColor: '#334155',
  },
  catBtnActive: { backgroundColor: '#6366f11a', borderColor: '#6366f1' },
  catIcon: { fontSize: 22, marginBottom: 4 },
  catLabel: { color: '#64748b', fontSize: 11, textAlign: 'center' },
  catLabelActive: { color: '#6366f1', fontWeight: '700' },
  submitBtn: { backgroundColor: '#6366f1', borderRadius: 14, padding: 18, alignItems: 'center' },
  submitBtnDisabled: { opacity: 0.5 },
  submitText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
