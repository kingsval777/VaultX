import { useState, useEffect, useCallback, useRef } from 'react';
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
  const dataRef = useRef(data);
  dataRef.current = data;

  const refresh = useCallback(async () => {
    if (!cachedKey) return;
    const raw = await loadVault(cachedKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      setData(parsed);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const commit = useCallback(async (newData: VaultData | ((prev: VaultData) => VaultData)) => {
    const resolved = typeof newData === 'function' ? newData(dataRef.current) : newData;
    setData(resolved);
    if (cachedKey) {
      await saveVault(JSON.stringify(resolved), cachedKey);
    }
  }, []);

  return { data, loaded, refresh, commit };
}
