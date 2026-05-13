import { NativeModules, Platform } from 'react-native';

const isNative = Platform.OS === 'android';

function getModule() {
  if (!isNative) return null;
  return NativeModules.AutofillModule as AutofillNativeModule | undefined;
}

interface AutofillCredential {
  id: string;
  title: string;
  username: string;
  password: string;
  url: string;
  packageName: string;
  webDomain: string;
}

interface AutofillNativeModule {
  saveCredential(data: AutofillCredential): Promise<boolean>;
  deleteCredential(id: string): Promise<boolean>;
  getAllCredentials(): Promise<AutofillCredential[]>;
  clearAll(): Promise<boolean>;
}

function extractDomain(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname;
  } catch {
    return '';
  }
}

export async function saveAutofillCredential(
  title: string,
  username: string,
  password: string,
  url: string,
): Promise<void> {
  const mod = getModule();
  if (!mod) return;
  await mod.saveCredential({
    id: Date.now().toString(),
    title,
    username,
    password,
    url,
    packageName: '',
    webDomain: extractDomain(url),
  });
}

export async function deleteAutofillCredential(id: string): Promise<void> {
  const mod = getModule();
  if (!mod) return;
  await mod.deleteCredential(id);
}

export async function syncAutofillCredentials(
  entries: { id: string; title: string; username: string; password: string; url: string }[],
): Promise<void> {
  const mod = getModule();
  if (!mod) return;
  const all = new Map<string, AutofillCredential>();
  for (const e of entries) {
    all.set(e.id, {
      id: e.id,
      title: e.title,
      username: e.username,
      password: e.password,
      url: e.url,
      packageName: '',
      webDomain: extractDomain(e.url),
    });
  }
  const existing = await mod.getAllCredentials();
  for (const e of existing) {
    if (!all.has(e.id)) {
      all.set(e.id, e);
    } else if (e.webDomain === '' && all.get(e.id)!.webDomain) {
      all.set(e.id, all.get(e.id)!);
    }
  }
  await mod.clearAll();
  for (const cred of all.values()) {
    await mod.saveCredential(cred);
  }
}
