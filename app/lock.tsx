import { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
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

const BIOMETRIC_KEY = 'vaultx_bio_key';
const isNative = Platform.OS !== 'web';

export default function LockScreen() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [isSetup, setIsSetup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bioAvailable, setBioAvailable] = useState(false);
  const [bioLabel, setBioLabel] = useState('');
  const [bioKeyExists, setBioKeyExists] = useState(false);
  const bioTried = useRef(false);
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const set = await isMasterPasswordSet();
      setIsSetup(set);

      if (isNative) {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const enrolled = await LocalAuthentication.isEnrolledAsync();
        if (hasHardware && enrolled) {
          setBioAvailable(true);
          const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
          if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
            setBioLabel('fingerprint');
          } else if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
            setBioLabel('face ID');
          } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
            setBioLabel('iris');
          } else {
            setBioLabel('biometric');
          }
        }

        if (set) {
          const key = await SecureStore.getItemAsync(BIOMETRIC_KEY);
          setBioKeyExists(key !== null);
        }
      }

      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!loading && isSetup && bioAvailable && bioKeyExists && !bioTried.current) {
      bioTried.current = true;
      autoBiometricUnlock();
    }
  }, [loading, isSetup, bioAvailable, bioKeyExists]);

  const autoBiometricUnlock = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock VaultX',
      fallbackLabel: 'Use password',
    });
    if (!result.success) return;
    await unlockWithBiometricKey();
  };

  const tryBiometricUnlock = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Unlock VaultX',
      fallbackLabel: 'Use password',
    });
    if (!result.success) {
      Alert.alert('Authentication failed', 'Could not verify your identity');
      return;
    }
    await unlockWithBiometricKey();
  };

  const unlockWithBiometricKey = async () => {
    try {
      const storedKey = await SecureStore.getItemAsync(BIOMETRIC_KEY);
      if (!storedKey) {
        Alert.alert('Error', 'No stored key found. Please use your master password.');
        return;
      }
      setCacheKey(storedKey);
      const existing = await loadVault(storedKey);
      if (!existing) {
        await saveVault(JSON.stringify(EMPTY_VAULT), storedKey);
      }
      router.replace('/(tabs)');
    } catch {
      Alert.alert('Error', 'Failed to unlock with biometrics. Use your master password.');
    }
  };

  const saveKeySecurely = async (key: string) => {
    if (!isNative) return;
    try {
      await SecureStore.setItemAsync(BIOMETRIC_KEY, key);
    } catch {}
  };

  const handleSubmit = async () => {
    if (isSetup) {
      const valid = await verifyMasterPassword(password);
      if (!valid) {
        Alert.alert('Error', 'Wrong master password');
        return;
      }
      const key = getEncryptionKey(password);
      setCacheKey(key);
      await saveKeySecurely(key);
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
      await saveKeySecurely(key);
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
      <Text style={styles.subtitle}>
        {isSetup ? 'Unlock your vault' : 'Create master password'}
      </Text>

      {bioAvailable && isSetup && (
        <TouchableOpacity style={styles.bioButton} onPress={tryBiometricUnlock}>
          <Text style={styles.bioButtonText}>
            Unlock with {bioLabel}
          </Text>
        </TouchableOpacity>
      )}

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
        <Text style={styles.buttonText}>
          {isSetup ? 'Unlock' : 'Create Vault'}
        </Text>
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
  bioButton: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#1a3a3a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#0a7ea4',
  },
  bioButtonText: {
    color: '#0a7ea4',
    fontSize: 16,
    fontWeight: '600',
  },
});
