import AsyncStorage from '@react-native-async-storage/async-storage';
import { encrypt, decrypt, hashMasterPassword } from './encryption';

const VAULT_KEY = 'vaultx_data';
const HASH_KEY = 'vaultx_hash';

export async function isMasterPasswordSet(): Promise<boolean> {
  const hash = await AsyncStorage.getItem(HASH_KEY);
  return hash !== null;
}

export async function verifyMasterPassword(password: string): Promise<boolean> {
  const stored = await AsyncStorage.getItem(HASH_KEY);
  if (!stored) return false;
  return stored === hashMasterPassword(password);
}

export async function setMasterPassword(password: string): Promise<void> {
  await AsyncStorage.setItem(HASH_KEY, hashMasterPassword(password));
}

export async function saveVault(data: string, encKey: string): Promise<void> {
  const encrypted = encrypt(data, encKey);
  await AsyncStorage.setItem(VAULT_KEY, encrypted);
}

export async function loadVault(encKey: string): Promise<string | null> {
  const encrypted = await AsyncStorage.getItem(VAULT_KEY);
  if (!encrypted) return null;
  return decrypt(encrypted, encKey);
}

export function getEncryptionKey(password: string): string {
  return hashMasterPassword(password);
}
