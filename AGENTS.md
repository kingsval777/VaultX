# VaultX — Password Manager App

## User Profile
- **Name:** David Val
- **Alias:** a mini cyber dev
- **Project:** VaultX — personal password/notes/emails/images manager
- **Also working on:** Pi Brew (Pi Network cyber cafe at `/root/termux_files/pibrew`)
- **Environment:** Ubuntu-Debian via Termux on Android
- **GitHub:** kingsval777
- **Email:** kingsval777@gmail.com
- **Repo:** https://github.com/kingsval777/VaultX.git

## Project Status
- [DONE] Scaffolded with `create-expo-app`
- [DONE] All app screens written (Lock, Dashboard, Passwords, Notes, Emails, Images)
- [DONE] Encryption utility (AES + SHA256 via crypto-js)
- [DONE] AsyncStorage persistence layer
- [DONE] `npm install --legacy-peer-deps` — SUCCESS (927 packages, 2026-05-12)
- [DONE] Package version fixes for Expo SDK 54
- [DONE] TypeScript: 0 errors
- [DONE] Create GitHub repo and push
- [TODO] Deploy to Vercel
- [TODO] Wire biometric auth (expo-local-authentication)
- [TODO] Add platform guards for web builds

## Stack
- React Native + Expo (Expo Router) + TypeScript
- Local encrypted storage (AsyncStorage + crypto-js AES)
- Image picker (expo-image-picker)
- Biometric auth available (expo-local-authentication — not yet wired)

## Project Location
`/root/termux_files/VaultX`

## File Structure
```
VaultX/
  app/
    _layout.tsx       # Root layout (lock → tabs)
    lock.tsx          # Master password lock screen
    (tabs)/
      _layout.tsx     # Tab navigator (5 tabs)
      index.tsx       # Dashboard
      passwords.tsx   # Password vault
      notes.tsx       # Notes/drafts
      emails.tsx      # Email account saver
      images.tsx      # Image saver with picker
  utils/
    encryption.ts     # AES encrypt/decrypt + SHA256 hashing
    storage.ts        # AsyncStorage wrapper
    types.ts          # TypeScript interfaces
    useVault.ts       # React hook for vault CRUD
  constants/
    theme.ts          # Colors and fonts
  components/
    haptic-tab.tsx    # Haptic tab button (iOS only, unused)
```

## Session Log — 2026-05-12

### Initial State
- Node_modules NOT installed (prior Termux cacache rename errors)
- All source code written and complete
- Node v20.19.2 (npm 10.9.8) — slightly below `>=20.19.4` required by react-native/metro, hence EBADENGINE warnings (non-blocking)

### npm Install Attempts
1. **Attempt 1:** `npm install --legacy-peer-deps` → timed out after 5min. Partial install (~590 packages)
2. **Attempt 2:** `npm install --prefer-offline --legacy-peer-deps` → hit **ENOTEMPTY** on `react-native` (classic Termux FS bug)
   - Fix: `rm -rf node_modules/react-native node_modules/.react-native-*`
3. **Attempt 3:** Same command → hit **ENOTEMPTY** on `acorn`
4. **Attempt 4:** `rm -rf node_modules package-lock.json` then retry → timed out after 10min
5. **Attempt 5 (SUCCESS):** Key fixes:
   - `rm -rf node_modules package-lock.json` (clean slate)
   - `npm config set cache /tmp/npm-cache` (bypass Termux FS bug by using /tmp)
   - `npm install --legacy-peer-deps --no-audit --no-fund` → **927 packages in 6min**

**Key fix for Termux ENOTEMPTY:** Set npm cache to `/tmp` before install.

### Source Code Review — All files read and verified
- **13 files** total across `app/`, `utils/`, `constants/`
- Styles use dark theme (`#0a0a0a` background)
- Tab colors: Passwords=#0a7ea4, Notes=#7c3aed, Emails=#059669, Images=#d97706

### TypeScript Check (2026-05-12)
- Initial `npx tsc --noEmit`: 2 errors
  - `components/themed-text.tsx` and `components/themed-view.tsx` imported `@/hooks/use-theme-color` which does not exist
  - These were leftover Expo scaffold files (unused, not imported anywhere in app)
  - **Fix:** Deleted both files (kept `haptic-tab.tsx` which compiles fine)
- **Re-check: 0 errors** — TypeScript compiles clean

### Package Version Fixes
- `@react-native-async-storage/async-storage`: 3.0.2 → **2.2.0** (SDK 54 compat)
- `expo-image-picker`: 56.0.6 → **17.0.11** (SDK 54 compat)
- `expo-local-authentication`: 56.0.3 → **17.0.8** (SDK 54 compat)
- Fixed via `npx expo install` (offline mode with bundledNativeModules.json)

### Known Issues
- Node version 20.19.2 vs required 20.19.4 → EBADENGINE warnings (non-blocking for dev)
- Termux filesystem bug (ENOTEMPTY on npm rename) — workaround: use `/tmp/npm-cache`
- `@/` path alias requires Expo's tsconfig.base — confirmed set up in tsconfig.json
- `haptic-tab.tsx` kept as unused component (future use)
- Metro Bundler hangs on web compilation in Termux (resource constraints)

### Web Build Issue
- `npx expo start --web` starts Metro but never finishes compiling
- Metro uses high CPU (44-50%) but never opens a listening port
- Suspected: Node 20.19.2 just below required 20.19.4, or Termux resource constraints
- Workaround: Deploy via Vercel to get proper web builds

## Network Issue (resolved)
`npm install` kept failing in Termux with cacache rename errors (filesystem issue). Fixed by setting npm cache to `/tmp/npm-cache` before install.

## Session — 2026-05-12 (cont.)
### GitHub Push
- **Pushed to:** https://github.com/kingsval777/VaultX.git (main)
- **Auth:** PAT — user will revoke after session

## Session — 2026-05-13

### Autosave Notes Feature
- Added debounced auto-save (1.2s) to Notes screen — notes are saved automatically as you type
- Updated `useVault.ts` `commit` to support functional updater `(prev: VaultData) => VaultData` for safe autosave
- Notes screen: explicit Save button still works (closes modal), but auto-save triggers on pause in typing
- TypeScript: 0 errors
- Added `vercel.json` for Expo static web export deployment

### GitHub Push
- **Pushed** to `main` (994a919) — autosave + vercel.json
- PAT provided by user (will be revoked after session)

### Biometric Unlock — DONE
- Added `expo-secure-store` dependency
- Lock screen: on password unlock, saves encryption key to SecureStore
- Lock screen: auto-tries biometric unlock on mount (if key exists in SecureStore)
- Lock screen: manual "Unlock with fingerprint/face ID" button always visible when biometrics available
- Fallback to password input if biometrics fail/cancelled
- Platform guards for web (no biometrics on web)

### Android Autofill Framework — WIP
- Prebuilt Android native project via `expo prebuild --platform android`
- Created `CredentialStore.kt` — JSON file-based credential storage
- Created `VaultxAutofillService.kt` — Android AutofillService (handles fill + save requests)
- Created `AutofillModule.kt` + `AutofillPackage.kt` — RN native module for JS ↔ native bridge
- Created `res/xml/autofill_service.xml` — service metadata
- Updated `AndroidManifest.xml` — registered service with `BIND_AUTOFILL_SERVICE` permission
- Updated `MainApplication.kt` — registered `AutofillPackage`
- Created `utils/autofill.ts` — JS wrapper for native autofill module
- **DONE:** Updated passwords screen to sync credentials to autofill store on save/delete
