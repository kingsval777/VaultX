import { useState, useEffect, useRef } from 'react';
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
import { NoteEntry } from '@/utils/types';

export default function NotesScreen() {
  const { data, commit } = useVault();
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const formDirty = useRef(false);

  const doAutoSave = () => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      if (!title) return;
      commit((prev) => {
        const list = [...prev.notes];
        if (editId) {
          const idx = list.findIndex((n) => n.id === editId);
          if (idx >= 0) list[idx] = { ...list[idx], title, content };
        } else {
          const entry: NoteEntry = {
            id: Date.now().toString(),
            title,
            content,
            createdAt: Date.now(),
          };
          list.push(entry);
          setEditId(entry.id);
        }
        return { ...prev, notes: list };
      });
    }, 1200);
  };

  useEffect(() => {
    return () => {
      if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    };
  }, []);

  useEffect(() => {
    if (editId === null && !title && !content) return;
    if (!formDirty.current) {
      formDirty.current = true;
      doAutoSave();
      return;
    }
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    doAutoSave();
  }, [title, content]);

  const resetForm = () => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    setTitle('');
    setContent('');
    setEditId(null);
    formDirty.current = false;
  };

  const handleSave = () => {
    if (!title) {
      Alert.alert('Error', 'Title is required');
      return;
    }
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    commit((prev) => {
      const list = [...prev.notes];
      if (editId) {
        const idx = list.findIndex((n) => n.id === editId);
        if (idx >= 0) list[idx] = { ...list[idx], title, content };
      } else {
        const entry: NoteEntry = {
          id: Date.now().toString(),
          title,
          content,
          createdAt: Date.now(),
        };
        list.push(entry);
      }
      return { ...prev, notes: list };
    });
    setModal(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Delete this note?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => commit((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== id) })),
      },
    ]);
  };

  const openEdit = (item: NoteEntry) => {
    setEditId(item.id);
    setTitle(item.title);
    setContent(item.content);
    setModal(true);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={data.notes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No notes saved yet</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => openEdit(item)} onLongPress={() => handleDelete(item.id)}>
            <Text style={styles.itemTitle}>{item.title}</Text>
            {item.content ? <Text style={styles.itemContent} numberOfLines={3}>{item.content}</Text> : null}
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
            <Text style={styles.modalTitle}>{editId ? 'Edit' : 'New'} Note</Text>
            <TextInput style={styles.input} placeholder="Title" placeholderTextColor="#666" value={title} onChangeText={setTitle} />
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Content"
              placeholderTextColor="#666"
              multiline
              numberOfLines={5}
              value={content}
              onChangeText={setContent}
            />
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
  itemContent: { color: '#888', fontSize: 14, marginTop: 6, lineHeight: 20 },
  fab: {
    position: 'absolute', bottom: 20, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#7c3aed',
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
  textArea: { minHeight: 100, textAlignVertical: 'top' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  cancel: { color: '#888', fontSize: 16, padding: 12 },
  saveBtn: { backgroundColor: '#7c3aed', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
