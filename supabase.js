import { readPhoto } from './src/safety/photoRead.mjs';
import 'react-native-url-polyfill/auto';
import { mobileAuth } from './src/safety/mobileAuth';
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

const authStorageKey = 'sth-acceptance-20261211';
const sessionStorage = mobileAuth(authStorageKey);

export const supabase = createClient(phase3Origin, publishableKey, {
  auth: {
    storage: sessionStorage,
    storageKey: authStorageKey,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// This copy is used only to identify an offline scoring session when Auth
// cannot refresh. The server still verifies every protected operation.
export async function readStoredScoringSession() {
  try { return JSON.parse(await sessionStorage.getItem(authStorageKey)); }
  catch { return null; }
}

export function scoreSessionClient(session) {
  return createClient(phase3Origin, publishableKey, {
    accessToken: async () => session.access_token,
    auth: {persistSession: false, autoRefreshToken: false, detectSessionInUrl: false},
  });
}

export async function reviewedImage(photo,signal){
  const {data,error}=await supabase.auth.getSession();
  if(error||!data.session||signal.aborted)return null;
  return readPhoto(phase3Origin,publishableKey,data.session.access_token,photo,signal);
}
