import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  Modal,
} from 'react-native';
import { useVault } from '@/utils/useVault';
import { EmailEntry } from '@/utils/types';

export default function EmailsScreen() {
  const { data, commit } = useVault();
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [provider, setProvider] = useState('');
  const [showPw, setShowPw] = useState<string | null>(null);

  const resetForm = () => {
    setLabel(''); setEmail(''); setPassword(''); setProvider(''); setEditId(null);
  };

  const handleSave = () => {
    if (!label || !email || !password) {
      Alert.alert('Error', 'Label, email and password are required');
      return;
    }
    const list = [...data.emails];
    if (editId) {
      const idx = list.findIndex((e) => e.id === editId);
      if (idx >= 0) list[idx] = { ...list[idx], label, email, password, provider };
    } else {
      const entry: EmailEntry = {
        id: Date.now().toString(), label, email, password, provider, createdAt: Date.now(),
      };
      list.push(entry);
    }
    commit({ ...data, emails: list });
    setModal(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Delete this email account?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => commit({ ...data, emails: data.emails.filter((e) => e.id !== id) }) },
    ]);
  };

  const openEdit = (item: EmailEntry) => {
    setEditId(item.id); setLabel(item.label); setEmail(item.email);
    setPassword(item.password); setProvider(item.provider); setModal(true);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={data.emails}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No emails saved yet</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => openEdit(item)} onLongPress={() => handleDelete(item.id)}>
            <Text style={styles.itemTitle}>{item.label}</Text>
            <Text style={styles.itemEmail}>{item.email}</Text>
            <View style={styles.pwRow}>
              <Text style={styles.itemPw}>{showPw === item.id ? item.password : '••••••••'}</Text>
              <TouchableOpacity onPress={() => setShowPw(showPw === item.id ? null : item.id)}>
                <Text style={styles.eye}>{showPw === item.id ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
            {item.provider ? <Text style={styles.itemProvider}>{item.provider}</Text> : null}
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => { resetForm(); setModal(true); }}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={modal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editId ? 'Edit' : 'New'} Email Account</Text>
            <TextInput style={styles.input} placeholder="Label (e.g. Gmail)" placeholderTextColor="#666" value={label} onChangeText={setLabel} />
            <TextInput style={styles.input} placeholder="Email" placeholderTextColor="#666" keyboardType="email-address" value={email} onChangeText={setEmail} />
            <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#666" secureTextEntry value={password} onChangeText={setPassword} />
            <TextInput style={styles.input} placeholder="Provider (optional)" placeholderTextColor="#666" value={provider} onChangeText={setProvider} />
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => { setModal(false); resetForm(); }}>
                <Text style={styles.cancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  list: { padding: 16, paddingBottom: 80 },
  empty: { color: '#666', textAlign: 'center', marginTop: 60, fontSize: 16 },
  item: { backgroundColor: '#151718', borderRadius: 12, padding: 16, marginBottom: 10 },
  itemTitle: { color: '#fff', fontSize: 17, fontWeight: '600' },
  itemEmail: { color: '#0a7ea4', fontSize: 14, marginTop: 2 },
  pwRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  itemPw: { color: '#888', fontSize: 14, fontFamily: 'monospace', flex: 1 },
  eye: { fontSize: 18, marginLeft: 8 },
  itemProvider: { color: '#666', fontSize: 12, marginTop: 4 },
  fab: {
    position: 'absolute', bottom: 20, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#059669',
    alignItems: 'center', justifyContent: 'center',
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#151718', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 40 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  input: { backgroundColor: '#1a1a1a', borderRadius: 10, padding: 14, fontSize: 15, color: '#fff', marginBottom: 10, borderWidth: 1, borderColor: '#333' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  cancel: { color: '#888', fontSize: 16, padding: 12 },
  saveBtn: { backgroundColor: '#059669', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
