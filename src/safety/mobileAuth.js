import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import { sessionStore } from './sessionStore.mjs';

export function mobileAuth(namespace) {
  const keyName = namespace + '.auth-key';
  const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
  const encode = (value) => new TextEncoder().encode(value);
  async function deviceKey(create) {
    const raw = await SecureStore.getItemAsync(keyName, options);
    if (raw) return AESEncryptionKey.import(raw, 'base64');
    if (!create) return null;
    const key = await AESEncryptionKey.generate(256);
    await SecureStore.setItemAsync(keyName, await key.encoded('base64'), options);
    return key;
  }
  return sessionStore(AsyncStorage, {
    async seal(name, value) {
      const key = await deviceKey(true);
      const sealed = await aesEncryptAsync(encode(value), key, { additionalData: encode(name) });
      return sealed.combined('base64');
    },
    async open(name, value) {
      const key = await deviceKey(false);
      if (!key) return null;
      try {
        const bytes = await aesDecryptAsync(AESSealedData.fromCombined(value), key, {
          additionalData: encode(name),
        });
        return new TextDecoder().decode(bytes);
      } catch {
        return null;
      }
    },
  });
}
