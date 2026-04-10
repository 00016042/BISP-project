import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  Alert, Modal, TextInput, ActivityIndicator, Platform,
} from 'react-native';
import { getCards, addCard, removeCard } from '../services/api';


export default function CardsScreen() {
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', bank_name: '', last_four: '', card_type: 'visa' });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await getCards();
      setCards(data);
    } catch (e) {
      console.log('Cards error:', e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleAdd = async () => {
    if (!form.name || !form.bank_name || !form.last_four)
      return Alert.alert('Error', 'Please fill all fields');
    if (form.last_four.length !== 4 || isNaN(form.last_four))
      return Alert.alert('Error', 'Last 4 digits must be 4 numbers');

    setSaving(true);
    try {
      await addCard(form);
      setShowModal(false);
      setForm({ name: '', bank_name: '', last_four: '', card_type: 'visa' });
      load();
    } catch (e) {
      Alert.alert('Error', 'Could not add card');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = (id) => {
    Alert.alert('Remove Card', 'Remove this card from your account?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: async () => { await removeCard(id); load(); } },
    ]);
  };

  const renderCard = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardBank}>{item.bank_name}</Text>
        <Text style={styles.cardType}>{item.card_type.toUpperCase()}</Text>
      </View>
      <Text style={styles.cardNumber}>•••• •••• •••• {item.last_four}</Text>
      <View style={styles.cardFooter}>
        <Text style={styles.cardName}>{item.name}</Text>
        <TouchableOpacity onPress={() => handleRemove(item.id)}>
          <Text style={styles.removeBtn}>Remove</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.title}>My Cards</Text>
        <TouchableOpacity style={styles.addBtn} onPress={() => setShowModal(true)}>
          <Text style={styles.addBtnText}>+ Add Card</Text>
        </TouchableOpacity>
      </View>

      {/* Card tracking info banner */}
      <View style={styles.plaidBanner}>
        <Text style={styles.plaidIcon}>💳</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.plaidTitle}>Card-Based Expense Tracking</Text>
          <Text style={styles.plaidDesc}>Add your bank cards here. When you log an expense, select which card you used. Your spending is tracked per card — no bank data sharing required.</Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator color="#6366f1" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={cards}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderCard}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>💳</Text>
              <Text style={styles.emptyText}>No cards added yet</Text>
              <Text style={styles.emptyHint}>Add a card to track your bank spending</Text>
            </View>
          }
          contentContainerStyle={{ paddingBottom: 24 }}
        />
      )}

      {/* Add Card Modal */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Add New Card</Text>

            <TextInput style={styles.input} placeholder="Card Nickname (e.g. My Visa)"
              placeholderTextColor="#64748b" value={form.name}
              onChangeText={(v) => setForm({ ...form, name: v })} />
            <TextInput style={styles.input} placeholder="Bank Name (e.g. Kapital Bank)"
              placeholderTextColor="#64748b" value={form.bank_name}
              onChangeText={(v) => setForm({ ...form, bank_name: v })} />
            <TextInput style={styles.input} placeholder="Last 4 Digits"
              placeholderTextColor="#64748b" value={form.last_four}
              onChangeText={(v) => setForm({ ...form, last_four: v })}
              keyboardType="number-pad" maxLength={4} />

            <Text style={styles.typeLabel}>Card Type</Text>
            <View style={styles.typeRow}>
              {['visa', 'mastercard', 'amex'].map((t) => (
                <TouchableOpacity
                  key={t}
                  style={[styles.typeChip, form.card_type === t && styles.typeChipActive]}
                  onPress={() => setForm({ ...form, card_type: t })}
                >
                  <Text style={[styles.typeChipText, form.card_type === t && styles.typeChipActiveText]}>
                    {t.charAt(0).toUpperCase() + t.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setShowModal(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleAdd} disabled={saving}>
                {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Add Card</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, marginTop: 8 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff' },
  addBtn: { backgroundColor: '#6366f1', borderRadius: 10, paddingVertical: 8, paddingHorizontal: 16 },
  addBtnText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  plaidBanner: {
    backgroundColor: '#1e293b', borderRadius: 12, padding: 14, flexDirection: 'row',
    gap: 12, marginBottom: 16, borderWidth: 1, borderColor: '#334155',
  },
  plaidIcon: { fontSize: 24 },
  plaidTitle: { color: '#fff', fontWeight: '700', fontSize: 13, marginBottom: 4 },
  plaidDesc: { color: '#64748b', fontSize: 12, lineHeight: 16 },
  card: {
    backgroundColor: '#1e3a5f', borderRadius: 20, padding: 24,
    marginBottom: 16, borderWidth: 1, borderColor: '#2d5a8e',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  cardBank: { color: '#94a3b8', fontSize: 14, fontWeight: '600' },
  cardType: { color: '#6366f1', fontSize: 13, fontWeight: '700' },
  cardNumber: { color: '#fff', fontSize: 20, letterSpacing: 4, fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', marginBottom: 20 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardName: { color: '#94a3b8', fontSize: 13 },
  removeBtn: { color: '#ef4444', fontSize: 13 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { color: '#94a3b8', fontSize: 18, fontWeight: '600' },
  emptyHint: { color: '#475569', fontSize: 13, marginTop: 6 },
  modalOverlay: { flex: 1, backgroundColor: '#00000099', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#1e293b', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold', marginBottom: 20 },
  input: {
    backgroundColor: '#0f172a', borderRadius: 12, padding: 14, color: '#fff',
    fontSize: 15, marginBottom: 12, borderWidth: 1, borderColor: '#334155',
  },
  typeLabel: { color: '#94a3b8', fontSize: 12, marginBottom: 10, textTransform: 'uppercase' },
  typeRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  typeChip: {
    flex: 1, padding: 10, borderRadius: 10, alignItems: 'center',
    backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#334155',
  },
  typeChipActive: { borderColor: '#6366f1', backgroundColor: '#6366f11a' },
  typeChipText: { color: '#64748b', fontSize: 13 },
  typeChipActiveText: { color: '#6366f1', fontWeight: '700' },
  modalBtns: { flexDirection: 'row', gap: 12 },
  cancelBtn: { flex: 1, backgroundColor: '#334155', borderRadius: 12, padding: 14, alignItems: 'center' },
  cancelText: { color: '#94a3b8', fontWeight: '600' },
  saveBtn: { flex: 1, backgroundColor: '#6366f1', borderRadius: 12, padding: 14, alignItems: 'center' },
  saveText: { color: '#fff', fontWeight: '700' },
});
