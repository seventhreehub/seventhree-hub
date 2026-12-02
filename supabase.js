import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const isPhase3Test = process.env.EXPO_PUBLIC_PHASE3_TEST === '1';
const supabaseUrl = (isPhase3Test
  ? process.env.EXPO_PUBLIC_PHASE3_SUPABASE_URL
  : process.env.EXPO_PUBLIC_SUPABASE_URL)?.trim()
  .replace(/\/rest\/v1\/?$/i, '')
  .replace(/\/+$/, '');
const supabaseAnonKey = (isPhase3Test
  ? process.env.EXPO_PUBLIC_PHASE3_SUPABASE_ANON_KEY
  : process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY)?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(isPhase3Test
    ? 'Missing the isolated Supabase configuration for this Phase 3 test build.'
    : 'Missing Supabase configuration. Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY in .env.');
}
const parsedUrl = new URL(supabaseUrl);
if (parsedUrl.protocol !== 'https:' || parsedUrl.pathname !== '/' || parsedUrl.search || parsedUrl.hash || parsedUrl.username || parsedUrl.password) {
  throw new Error('The Supabase URL must be the HTTPS project base URL, without an API path.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});