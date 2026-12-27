// Used only by the Firebase-free review APK. There is no server picker.
import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, Text, Pressable } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const slot = 'sth.review.phase3';
const valid = value => /^sb_publishable_[A-Za-z0-9_-]+$/.test(value || '');
let verified = null;
export function reviewKey() {
  if (!verified) throw Error('Phase 3 setup required');
  return verified;
}

export default function ReviewSetup({ sharedContent }) {
  const [ready, setReady] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let active = true;
    SecureStore.getItemAsync(slot).then(value => {
      if (active && valid(value)) {
        verified = value;
        setReady(true);
      }
    }).catch(() => {
      if (active) setMessage('Unlock this device and try again.');
    }).finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);
  async function connect() {
    if (busy) return;
    const value = input.trim();
    if (!valid(value)) return setMessage('Use only the Phase 3 publishable key.');
    setBusy(true);
    setMessage('');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch('https://djinsuxoqmbuxorfiqzd.supabase.co/auth/v1/settings', {
        headers: { apikey: value }, redirect: 'error', cache: 'no-store', signal: controller.signal,
      });
      if (!response.ok || response.redirected || typeof (await response.json()).external !== 'object')
        throw Error('Unavailable');
      await SecureStore.setItemAsync(slot, value);
      verified = value;
      setInput('');
      setReady(true);
    } catch {
      setMessage('Could not verify Phase 3. Check your connection and the test key.');
    } finally {
      clearTimeout(timer);
      setBusy(false);
    }
  }
  if (ready) {
    // Delay importing the app until the isolated Supabase client can initialise.
    const App = require('../App').default;
    return <App sharedContent={sharedContent} />;
  }
  return <ScrollView keyboardShouldPersistTaps="handled" style={{backgroundColor:'#101014'}}
    contentContainerStyle={{padding:28,paddingTop:94,gap:18}}>
    <Text accessibilityRole="header" style={{color:'#ff966a',fontSize:26,fontWeight:'800'}}>SevenThree Test</Text>
    <Text style={{color:'white',fontSize:16}}>Internal testing only · Phase 3{ '\n' }djinsuxoqmbuxorfiqzd</Text>
    <Text style={{color:'white'}}>Enter the publishable key for this test project once. Never enter a password or secret key here.</Text>
    <TextInput accessibilityLabel="Phase 3 publishable key" value={input} onChangeText={setInput}
      editable={!busy} secureTextEntry autoCorrect={false} autoCapitalize="none" autoComplete="off"
      style={{color:'white',borderWidth:1,borderColor:'#aaa',borderRadius:9,minHeight:52,padding:14}}/>
    <Pressable accessibilityRole="button" accessibilityState={{busy,disabled:busy}} disabled={busy}
      onPress={connect} style={({pressed})=>({opacity:pressed||busy?0.65:1,backgroundColor:'#ff966a',padding:16,borderRadius:9})}>
      <Text style={{color:'#101014',fontWeight:'800'}}>{busy?'Checking…':'Open Phase 3'}</Text>
    </Pressable>
    <Text accessibilityLiveRegion="polite" style={{color:'white'}}>{message}</Text>
  </ScrollView>;
}
