import AsyncStorage from '@react-native-async-storage/async-storage';
import {AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync} from 'expo-crypto';
import {Platform} from 'react-native';
import {CorruptScoreDraftsError, createScoreVault} from './drafts.mjs';

const storageKey = owner => 'sth-phase3-score-v1.' + owner;
const keyName = owner => storageKey(owner) + '.key';
const associatedData = owner => new TextEncoder().encode(storageKey(owner));

async function deviceKey(owner, create) {
  // Existing builds without this native module can still open the application.
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') throw new Error('Mobile storage required');
  const store = await import('expo-secure-store');
  const options = {keychainAccessible: store.WHEN_UNLOCKED_THIS_DEVICE_ONLY};
  const saved = await store.getItemAsync(keyName(owner), options);
  if (saved) {
    try { return await AESEncryptionKey.import(saved, 'base64'); }
    catch { throw new CorruptScoreDraftsError('Scoring key is unreadable'); }
  }
  if (!create) throw new CorruptScoreDraftsError('Scoring key is missing');
  const key = await AESEncryptionKey.generate(256);
  await store.setItemAsync(keyName(owner), await key.encoded('base64'), options);
  return key;
}

export const scoreVault = createScoreVault({
  read: owner => AsyncStorage.getItem(storageKey(owner)),
  write: (owner, ciphertext) => AsyncStorage.setItem(storageKey(owner), ciphertext),
  remove: owner => AsyncStorage.removeItem(storageKey(owner)),
  async purge(owner) {
    const store = await import('expo-secure-store');
    await store.deleteItemAsync(keyName(owner));
    await AsyncStorage.removeItem(storageKey(owner));
  },
  async seal(owner, plaintext) {
    const key = await deviceKey(owner, true);
    const sealed = await aesEncryptAsync(new TextEncoder().encode(plaintext), key, {additionalData: associatedData(owner)});
    return sealed.combined('base64');
  },
  async open(owner, ciphertext) {
    const key = await deviceKey(owner, false);
    try {
      const plaintext = await aesDecryptAsync(AESSealedData.fromCombined(ciphertext), key, {additionalData: associatedData(owner)});
      return new TextDecoder().decode(plaintext);
    } catch {
      throw new CorruptScoreDraftsError('Scoring data is unreadable');
    }
  },
});
