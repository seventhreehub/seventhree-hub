import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const phase3Origin = 'https://djinsuxoqmbuxorfiqzd.supabase.co';
const configuredOrigin = process.env.EXPO_PUBLIC_PHASE3_SUPABASE_URL?.trim();
const publishableKey = process.env.EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY?.trim();

if (process.env.EXPO_PUBLIC_PHASE3_TEST !== '1' || !configuredOrigin || !publishableKey) {
  throw new Error('Launch this owner testing branch with npm run start:phase3.');
}

if (configuredOrigin.replace(/\/$/, '') !== phase3Origin || !/^sb_publishable_[A-Za-z0-9_-]+$/.test(publishableKey)) {
  throw new Error('This owner testing build accepts only the isolated Phase 3 project and its publishable key.');
}

export const supabase = createClient(phase3Origin, publishableKey, {
  auth: {
    storage: AsyncStorage,
    storageKey: 'sth-acceptance-20261211',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
