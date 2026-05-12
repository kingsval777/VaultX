import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  isMasterPasswordSet,
  setMasterPassword,
  verifyMasterPassword,
  getEncryptionKey,
  saveVault,
  loadVault,
} from '@/utils/storage';
import { setCacheKey } from '@/utils/useVault';
import { VaultData } from '@/utils/types';

const EMPTY_VAULT: VaultData = {
  passwords: [],
  notes: [],
  emails: [],
  images: [],
};

export default function LockScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSetup, setIsSetup] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const set = await isMasterPasswordSet();
      setIsSetup(set);
      setLoading(false);
    })();
  }, []);

  const handleSubmit = async () => {
    if (isSetup) {
      const valid = await verifyMasterPassword(password);
      if (!valid) {
        Alert.alert('Error', 'Wrong master password');
        return;
      }
      const key = getEncryptionKey(password);
      setCacheKey(key);
      const existing = await loadVault(key);
      if (!existing) {
        await saveVault(JSON.stringify(EMPTY_VAULT), key);
      }
      router.replace('/(tabs)');
    } else {
      if (password.length < 4) {
        Alert.alert('Error', 'Password must be at least 4 characters');
        return;
      }
      if (password !== confirm) {
        Alert.alert('Error', 'Passwords do not match');
        return;
      }
      await setMasterPassword(password);
      const key = getEncryptionKey(password);
      setCacheKey(key);
      await saveVault(JSON.stringify(EMPTY_VAULT), key);
      router.replace('/(tabs)');
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>VaultX</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <Text style={styles.icon}>🔐</Text>
      <Text style={styles.title}>VaultX</Text>
      <Text style={styles.subtitle}>{isSetup ? 'Unlock your vault' : 'Create master password'}</Text>

      <TextInput
        style={styles.input}
        placeholder="Master password"
        placeholderTextColor="#666"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      {!isSetup && (
        <TextInput
          style={styles.input}
          placeholder="Confirm password"
          placeholderTextColor="#666"
          secureTextEntry
          value={confirm}
          onChangeText={setConfirm}
        />
      )}

      <TouchableOpacity style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>{isSetup ? 'Unlock' : 'Create Vault'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  icon: {
    fontSize: 64,
    marginBottom: 16,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    marginBottom: 32,
  },
  input: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#fff',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#333',
  },
  button: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#0a7ea4',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
});
