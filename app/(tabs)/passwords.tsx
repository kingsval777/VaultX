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
import { PasswordEntry } from '@/utils/types';
import { saveAutofillCredential, deleteAutofillCredential } from '@/utils/autofill';

export default function PasswordsScreen() {
  const { data, commit } = useVault();
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [url, setUrl] = useState('');
  const [showPw, setShowPw] = useState<string | null>(null);

  const resetForm = () => {
    setTitle('');
    setUsername('');
    setPassword('');
    setUrl('');
    setEditId(null);
  };

  const handleSave = async () => {
    if (!title || !username || !password) {
      Alert.alert('Error', 'Title, username and password are required');
      return;
    }
    const list = [...data.passwords];
    let savedId = editId;
    if (editId) {
      const idx = list.findIndex((p) => p.id === editId);
      if (idx >= 0) list[idx] = { ...list[idx], title, username, password, url };
    } else {
      const entry: PasswordEntry = {
        id: Date.now().toString(),
        title,
        username,
        password,
        url,
        createdAt: Date.now(),
      };
      savedId = entry.id;
      list.push(entry);
    }
    commit({ ...data, passwords: list });
    if (savedId) {
      await saveAutofillCredential(title, username, password, url);
    }
    setModal(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Delete this password?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          commit({ ...data, passwords: data.passwords.filter((p) => p.id !== id) });
          await deleteAutofillCredential(id);
        },
      },
    ]);
  };

  const openEdit = (item: PasswordEntry) => {
    setEditId(item.id);
    setTitle(item.title);
    setUsername(item.username);
    setPassword(item.password);
    setUrl(item.url);
    setModal(true);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={data.passwords}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No passwords saved yet</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => openEdit(item)} onLongPress={() => handleDelete(item.id)}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            <Text style={styles.itemSub}>{item.username}</Text>
            <View style={styles.pwRow}>
              <Text style={styles.itemPw}>
                {showPw === item.id ? item.password : '••••••••'}
              </Text>
              <TouchableOpacity onPress={() => setShowPw(showPw === item.id ? null : item.id)}>
                <Text style={styles.eye}>{showPw === item.id ? '🙈' : '👁️'}</Text>
              </TouchableOpacity>
            </View>
            {item.url ? <Text style={styles.itemUrl}>{item.url}</Text> : null}
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity
        style={styles.fab}
        onPress={() => { resetForm(); setModal(true); }}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={modal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editId ? 'Edit' : 'New'} Password</Text>
            <TextInput style={styles.input} placeholder="Title" placeholderTextColor="#666" value={title} onChangeText={setTitle} />
            <TextInput style={styles.input} placeholder="Username" placeholderTextColor="#666" value={username} onChangeText={setUsername} />
            <TextInput style={styles.input} placeholder="Password" placeholderTextColor="#666" secureTextEntry value={password} onChangeText={setPassword} />
            <TextInput style={styles.input} placeholder="URL (optional)" placeholderTextColor="#666" value={url} onChangeText={setUrl} />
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
  item: {
    backgroundColor: '#151718',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  itemTitle: { color: '#fff', fontSize: 17, fontWeight: '600' },
  itemSub: { color: '#888', fontSize: 14, marginTop: 2 },
  pwRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  itemPw: { color: '#0a7ea4', fontSize: 14, fontFamily: 'monospace', flex: 1 },
  eye: { fontSize: 18, marginLeft: 8 },
  itemUrl: { color: '#666', fontSize: 12, marginTop: 4 },
  fab: {
    position: 'absolute', bottom: 20, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#0a7ea4',
    alignItems: 'center', justifyContent: 'center',
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modal: {
    backgroundColor: '#151718',
    borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, paddingBottom: 40,
  },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  input: {
    backgroundColor: '#1a1a1a',
    borderRadius: 10, padding: 14, fontSize: 15, color: '#fff',
    marginBottom: 10, borderWidth: 1, borderColor: '#333',
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  cancel: { color: '#888', fontSize: 16, padding: 12 },
  saveBtn: { backgroundColor: '#0a7ea4', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
