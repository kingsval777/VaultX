import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { useVault } from '@/utils/useVault';

export default function Dashboard() {
  const { data } = useVault();

  const cards = [
    { label: 'Passwords', count: data.passwords.length, icon: '🔑', color: '#0a7ea4' },
    { label: 'Notes', count: data.notes.length, icon: '📝', color: '#7c3aed' },
    { label: 'Emails', count: data.emails.length, icon: '✉️', color: '#059669' },
    { label: 'Images', count: data.images.length, icon: '🖼️', color: '#d97706' },
  ];

  const total = data.passwords.length + data.notes.length + data.emails.length + data.images.length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.greeting}>Welcome back</Text>
      <Text style={styles.title}>Your Vault</Text>
      <Text style={styles.stats}>{total} items stored securely</Text>

      <View style={styles.grid}>
        {cards.map((card) => (
          <View key={card.label} style={[styles.card, { borderLeftColor: card.color }]}>
            <Text style={styles.cardIcon}>{card.icon}</Text>
            <Text style={styles.cardCount}>{card.count}</Text>
            <Text style={styles.cardLabel}>{card.label}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  content: {
    padding: 20,
  },
  greeting: {
    fontSize: 16,
    color: '#888',
    marginBottom: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 4,
  },
  stats: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  card: {
    width: '47%',
    backgroundColor: '#151718',
    borderRadius: 16,
    padding: 20,
    borderLeftWidth: 3,
  },
  cardIcon: {
    fontSize: 28,
    marginBottom: 8,
  },
  cardCount: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  cardLabel: {
    fontSize: 14,
    color: '#888',
    marginTop: 4,
  },
});
