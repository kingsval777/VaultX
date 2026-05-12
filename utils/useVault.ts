import { useState, useEffect, useCallback } from 'react';
import { getEncryptionKey, loadVault, saveVault } from './storage';
import { VaultData } from './types';

const EMPTY: VaultData = {
  passwords: [],
  notes: [],
  emails: [],
  images: [],
};

let cachedKey = '';

export function setCacheKey(key: string) {
  cachedKey = key;
}

export function useVault() {
  const [data, setData] = useState<VaultData>(EMPTY);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    if (!cachedKey) return;
    const raw = await loadVault(cachedKey);
    if (raw) {
      setData(JSON.parse(raw));
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const commit = useCallback(async (newData: VaultData) => {
    setData(newData);
    if (cachedKey) {
      await saveVault(JSON.stringify(newData), cachedKey);
    }
  }, []);

  return { data, loaded, refresh, commit };
}
