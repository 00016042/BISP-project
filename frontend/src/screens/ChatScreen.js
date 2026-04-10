import React, { useState, useRef, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, FlatList,
  StyleSheet, KeyboardAvoidingView, Platform, ActivityIndicator,
  ScrollView,
} from 'react-native';
import { sendChatMessage, getCards } from '../services/api';
import { useAuth } from '../context/AuthContext';

const SUGGESTIONS = [
  'I spent $45 on groceries today',
  'Paid $30 for taxi',
  'Received $2000 salary',
  'How much did I spend this month?',
];

export default function ChatScreen() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    {
      id: '0', role: 'assistant',
      text: `Hi ${user?.name?.split(' ')[0]}! 👋 I'm your AI finance assistant powered by Gemini.\n\nSelect a card below, then tell me about an expense and I'll record it instantly!\n\nTry: "I spent $50 on food today"`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [cards, setCards] = useState([]);
  const [selectedCard, setSelectedCard] = useState(null);
  const flatListRef = useRef(null);

  useEffect(() => {
    getCards()
      .then(({ data }) => setCards(data))
      .catch(() => {});
  }, []);

  const sendMessage = async (text) => {
    const msgText = text || input.trim();
    if (!msgText) return;

    const userMsg = { id: Date.now().toString(), role: 'user', text: msgText };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const { data } = await sendChatMessage(msgText, selectedCard);
      const botMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        text: data.reply,
        transaction: data.transaction_created,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (e) {
      setMessages((prev) => [
        ...prev,
        { id: (Date.now() + 1).toString(), role: 'assistant', text: 'Sorry, something went wrong. Please try again.' },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const selectedCardObj = cards.find((c) => c.id === selectedCard);

  const renderItem = ({ item }) => (
    <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.botBubble]}>
      {item.role === 'assistant' && <Text style={styles.botLabel}>🤖 AI Assistant</Text>}
      <Text style={[styles.bubbleText, item.role === 'user' && styles.userText]}>{item.text}</Text>
      {item.transaction && (
        <View style={styles.txCard}>
          <Text style={styles.txCardTitle}>✅ Transaction Recorded</Text>
          <Text style={styles.txCardDetail}>
            {item.transaction.type === 'income' ? '+' : '-'}${item.transaction.amount} · {item.transaction.category}
            {item.transaction.card_id ? ' · 💳 Card linked' : ''}
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <View style={styles.header}>
        <Text style={styles.title}>AI Finance Assistant</Text>
        <Text style={styles.subtitle}>Powered by Google Gemini</Text>
      </View>

      {/* Card Selector */}
      <View style={styles.cardSelectorBox}>
        <Text style={styles.cardSelectorLabel}>
          {selectedCardObj
            ? `💳 ${selectedCardObj.name} (••${selectedCardObj.last_four})`
            : '💳 No card selected'}
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.cardScroll}>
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
                {card.name} ••{card.last_four}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 16, paddingBottom: 8 }}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: false })}
      />

      {/* Quick Suggestions */}
      {messages.length <= 1 && (
        <View style={styles.suggestions}>
          <Text style={styles.suggestLabel}>Try saying:</Text>
          <View style={styles.suggestRow}>
            {SUGGESTIONS.slice(0, 3).map((s) => (
              <TouchableOpacity key={s} style={styles.suggestChip} onPress={() => sendMessage(s)}>
                <Text style={styles.suggestText}>{s}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {loading && (
        <View style={styles.typing}>
          <ActivityIndicator size="small" color="#6366f1" />
          <Text style={styles.typingText}>AI is thinking...</Text>
        </View>
      )}

      <View style={styles.inputRow}>
        <TextInput
          style={styles.input}
          placeholder="Tell me about an expense..."
          placeholderTextColor="#64748b"
          value={input}
          onChangeText={setInput}
          multiline
          onSubmitEditing={() => sendMessage()}
        />
        <TouchableOpacity style={styles.sendBtn} onPress={() => sendMessage()} disabled={loading || !input.trim()}>
          <Text style={styles.sendIcon}>➤</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a' },
  header: { padding: 16, paddingTop: 20, borderBottomWidth: 1, borderBottomColor: '#1e293b' },
  title: { fontSize: 20, fontWeight: 'bold', color: '#fff' },
  subtitle: { fontSize: 12, color: '#6366f1', marginTop: 2 },

  // Card selector
  cardSelectorBox: {
    backgroundColor: '#1e293b', borderBottomWidth: 1, borderBottomColor: '#334155',
    paddingHorizontal: 16, paddingVertical: 10,
  },
  cardSelectorLabel: { color: '#94a3b8', fontSize: 12, marginBottom: 8, fontWeight: '600' },
  cardScroll: { flexDirection: 'row' },
  cardChip: {
    backgroundColor: '#0f172a', borderRadius: 20, paddingVertical: 6, paddingHorizontal: 14,
    marginRight: 8, borderWidth: 1, borderColor: '#334155',
  },
  cardChipActive: { borderColor: '#6366f1', backgroundColor: '#6366f11a' },
  cardChipText: { color: '#64748b', fontSize: 12, fontWeight: '600' },
  cardChipTextActive: { color: '#6366f1' },

  bubble: { maxWidth: '85%', marginBottom: 12, borderRadius: 16, padding: 14 },
  botBubble: { backgroundColor: '#1e293b', alignSelf: 'flex-start' },
  userBubble: { backgroundColor: '#6366f1', alignSelf: 'flex-end' },
  botLabel: { color: '#6366f1', fontSize: 11, fontWeight: '700', marginBottom: 6 },
  bubbleText: { color: '#cbd5e1', fontSize: 15, lineHeight: 22 },
  userText: { color: '#fff' },
  txCard: {
    marginTop: 10, backgroundColor: '#0f172a', borderRadius: 10,
    padding: 10, borderLeftWidth: 3, borderLeftColor: '#22c55e',
  },
  txCardTitle: { color: '#22c55e', fontSize: 12, fontWeight: '700', marginBottom: 2 },
  txCardDetail: { color: '#94a3b8', fontSize: 13 },
  suggestions: { paddingHorizontal: 16, paddingVertical: 8 },
  suggestLabel: { color: '#64748b', fontSize: 12, marginBottom: 8 },
  suggestRow: { gap: 8 },
  suggestChip: {
    backgroundColor: '#1e293b', borderRadius: 20, paddingVertical: 8,
    paddingHorizontal: 14, borderWidth: 1, borderColor: '#334155',
  },
  suggestText: { color: '#94a3b8', fontSize: 13 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingBottom: 8 },
  typingText: { color: '#64748b', fontSize: 13 },
  inputRow: {
    flexDirection: 'row', padding: 12, gap: 10, borderTopWidth: 1,
    borderTopColor: '#1e293b', alignItems: 'flex-end',
  },
  input: {
    flex: 1, backgroundColor: '#1e293b', borderRadius: 20, paddingHorizontal: 16,
    paddingVertical: 12, color: '#fff', fontSize: 15, maxHeight: 100,
    borderWidth: 1, borderColor: '#334155',
  },
  sendBtn: {
    backgroundColor: '#6366f1', width: 46, height: 46, borderRadius: 23,
    justifyContent: 'center', alignItems: 'center',
  },
  sendIcon: { color: '#fff', fontSize: 18 },
});
