import CryptoJS from 'crypto-js';

const SALT = 'VaultX_salt_2024';

export function hashMasterPassword(password: string): string {
  return CryptoJS.SHA256(password + SALT).toString();
}

export function encrypt(data: string, key: string): string {
  return CryptoJS.AES.encrypt(data, key).toString();
}

export function decrypt(ciphertext: string, key: string): string {
  const bytes = CryptoJS.AES.decrypt(ciphertext, key);
  return bytes.toString(CryptoJS.enc.Utf8);
}
