import TouchableOpacity from '../Action';
import React, { useEffect, useState } from 'react';
import { AppState, Text,  View } from 'react-native';
import { useTheme } from '../../theme';
import { supabase } from '../../supabase';
import { start, stop, receive, display } from './contract.mjs';

const seconds = () => Math.floor(Date.now() / 1000);
export default function Preview({ fixture, version, owner, live }) {
  const { styles: s } = useTheme();
  const [tracking, toggle] = useState(false);
  const [state, set] = useState(stop);
  const [notice, note] = useState('');
  useEffect(() => {
    if (!tracking) return;
    let active = true,
      fetching = false;
    let current = start(fixture, version);
    function end(message) {
      active = false;
      set(stop());
      toggle(false);
      note(message);
    }
    async function check() {
      if (!active || fetching || current.status === 'official') return;
      fetching = true;
      try {
        const { data, error } = await supabase.rpc('live_score_preview', {
          fixture,
          expected_user: owner,
        });
        if (!active) return;
        if (error || !data) return end('No approved live scoreboard available.');
        current = receive(current, data, seconds());
        if (current.status === 'stopped')
          return end('Preview unavailable. Check the match for updates.');
        set(current);
      } catch {
        if (active) end('Connection lost. Preview stopped.');
      } finally {
        fetching = false;
      }
    }
    void check();
    const polling = setInterval(check, 30000);
    const firstDeadline = seconds() + 20;
    const timer = setInterval(() => {
      if (active && seconds() >= (current.deadline || firstDeadline))
        end(current.status === 'official' ? 'Match finished.' : 'Last check expired. Preview stopped.');
    }, 1000);
    const subscription = AppState.addEventListener('change', (v) => {
      if (active && v !== 'active') end('Preview stopped.');
    });
    return () => {
      active = false;
      clearInterval(timer);
      clearInterval(polling);
      subscription.remove();
    };
  }, [tracking, fixture, version, owner]);
  if (!live && !tracking) return null;
  const card = display(state, seconds());
  return (
    <View style={s.sectionRow}>
      <Text style={s.cardTag}>Simulation only · no device notifications</Text>
      {!!card && (
        <View accessible accessibilityLiveRegion="polite">
          <Text style={s.cardTitle}>
            {card.first} {card.score} {card.second}
          </Text>
          <Text style={s.cardSub}>
            {card.official ? 'Official · finished' : 'Live · provisional'} · Checked{' '}
            {new Date(state.checked * 1000).toLocaleTimeString()}
          </Text>
        </View>
      )}
      <Text style={s.cardSub}>
        {notice ||
          (tracking && !card ? 'Checking approval…' : 'Only cleared two-team matches are supported.')}
      </Text>
      <TouchableOpacity
        accessibilityRole="button"
        style={s.manageClubBtn}
        onPress={() => {
          set(stop());
          note('');
          toggle((v) => !v);
        }}
      >
        <Text style={s.manageClubBtnText}>{tracking ? 'Stop preview' : 'Start score preview'}</Text>
      </TouchableOpacity>
    </View>
  );
}
