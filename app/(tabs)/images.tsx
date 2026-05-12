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
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useVault } from '@/utils/useVault';
import { ImageEntry } from '@/utils/types';

export default function ImagesScreen() {
  const { data, commit } = useVault();
  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [label, setLabel] = useState('');
  const [uri, setUri] = useState('');

  const resetForm = () => {
    setLabel('');
    setUri('');
    setEditId(null);
  };

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.5,
      base64: true,
    });
    if (!result.canceled && result.assets[0]) {
      setUri(result.assets[0].uri);
    }
  };

  const handleSave = () => {
    if (!label || !uri) {
      Alert.alert('Error', 'Label and image are required');
      return;
    }
    const list = [...data.images];
    if (editId) {
      const idx = list.findIndex((i) => i.id === editId);
      if (idx >= 0) list[idx] = { ...list[idx], label, uri };
    } else {
      const entry: ImageEntry = {
        id: Date.now().toString(), label, uri, createdAt: Date.now(),
      };
      list.push(entry);
    }
    commit({ ...data, images: list });
    setModal(false);
    resetForm();
  };

  const handleDelete = (id: string) => {
    Alert.alert('Delete', 'Delete this image?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => commit({ ...data, images: data.images.filter((i) => i.id !== id) }) },
    ]);
  };

  const openEdit = (item: ImageEntry) => {
    setEditId(item.id); setLabel(item.label); setUri(item.uri); setModal(true);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={data.images}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        numColumns={2}
        columnWrapperStyle={styles.row}
        ListEmptyComponent={<Text style={styles.empty}>No images saved yet</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.item} onPress={() => openEdit(item)} onLongPress={() => handleDelete(item.id)}>
            <Image source={{ uri: item.uri }} style={styles.thumb} />
            <Text style={styles.itemLabel}>{item.label}</Text>
          </TouchableOpacity>
        )}
      />

      <TouchableOpacity style={styles.fab} onPress={() => { resetForm(); setModal(true); }}>
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>

      <Modal visible={modal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>{editId ? 'Edit' : 'New'} Image</Text>
            <TextInput style={styles.input} placeholder="Label" placeholderTextColor="#666" value={label} onChangeText={setLabel} />
            {uri ? <Image source={{ uri }} style={styles.preview} /> : null}
            <TouchableOpacity style={styles.pickBtn} onPress={pickImage}>
              <Text style={styles.pickText}>Pick Image</Text>
            </TouchableOpacity>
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
  row: { gap: 10 },
  empty: { color: '#666', textAlign: 'center', marginTop: 60, fontSize: 16 },
  item: { flex: 1, backgroundColor: '#151718', borderRadius: 12, padding: 10, marginBottom: 10 },
  thumb: { width: '100%', height: 120, borderRadius: 8, backgroundColor: '#222' },
  itemLabel: { color: '#fff', fontSize: 14, fontWeight: '500', marginTop: 6, textAlign: 'center' },
  fab: {
    position: 'absolute', bottom: 20, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#d97706',
    alignItems: 'center', justifyContent: 'center',
    elevation: 6,
  },
  fabText: { color: '#fff', fontSize: 28, lineHeight: 30 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'flex-end' },
  modal: { backgroundColor: '#151718', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 40 },
  modalTitle: { color: '#fff', fontSize: 20, fontWeight: '700', marginBottom: 16 },
  input: { backgroundColor: '#1a1a1a', borderRadius: 10, padding: 14, fontSize: 15, color: '#fff', marginBottom: 10, borderWidth: 1, borderColor: '#333' },
  preview: { width: '100%', height: 160, borderRadius: 10, marginBottom: 10, backgroundColor: '#222' },
  pickBtn: { backgroundColor: '#333', borderRadius: 10, padding: 14, alignItems: 'center', marginBottom: 10 },
  pickText: { color: '#fff', fontSize: 15, fontWeight: '500' },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 12, marginTop: 8 },
  cancel: { color: '#888', fontSize: 16, padding: 12 },
  saveBtn: { backgroundColor: '#d97706', borderRadius: 10, paddingVertical: 12, paddingHorizontal: 24 },
  saveText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
