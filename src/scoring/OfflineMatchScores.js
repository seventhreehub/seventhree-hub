import React, {useEffect, useEffectEvent, useState} from 'react';
import {ActivityIndicator, Alert, ScrollView, Text} from 'react-native';
import {useTheme} from '../../theme';
import {MatchScoreEditor, ScoreButton} from './MatchScoreEditor';
import {CorruptScoreDraftsError, offlineScoreAllowed, scoreDraftChanged, scoringIdentity} from './drafts.mjs';
import {scoreVault} from './scoreVault';

export default function OfflineMatchScores({session, retry, signOut}) {
  const {styles} = useTheme();
  const identity = scoringIdentity(session);
  const [items, setItems] = useState(null);
  const [failure, setFailure] = useState('');
  const [selected, select] = useState(null);
  async function reload(active = () => true) {
    try {
      const rows = identity ? await scoreVault.list(identity.owner) : await Promise.resolve([]);
      if (active()) {
        setFailure('');
        setItems(rows.filter(record => offlineScoreAllowed(record, identity)));
      }
    } catch (error) {
      if (active()) {
        setItems([]);
        setFailure(error instanceof CorruptScoreDraftsError ? 'corrupt' : 'unavailable');
      }
    }
  }
  const reloadScope = useEffectEvent(reload);
  useEffect(() => {
    let active = true;
    const scheduled = setTimeout(() => { void reloadScope(() => active); }, 0);
    return () => { clearTimeout(scheduled); active = false; };
  }, [identity?.owner, identity?.sessionId]);
  function discardCorrupt() {
    Alert.alert('Discard unreadable scoring drafts?', 'This removes the unreadable drafts from this device.', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Discard', style: 'destructive', onPress: async () => {
        try { await scoreVault.discardCorrupt(identity.owner); setFailure(''); reload(); }
        catch { setFailure('unavailable'); }
      }},
    ]);
  }
  return <ScrollView style={styles.container} contentContainerStyle={{padding: 24, paddingTop: 70}} keyboardShouldPersistTaps="handled">
    <Text style={styles.sectionTitle}>Offline scoring</Text>
    <Text style={styles.postBody}>Continue a match opened on this device with this session. Reconnect to confirm access and send scores.</Text>
    {selected ? <>
      <Text style={styles.cardTitle}>{selected.title}</Text>
      <MatchScoreEditor key={selected.id} id={selected.id} session={session} editing offlineOnly onClose={() => {select(null); reload();}} />
    </> : <>
      {items === null && <ActivityIndicator />}
      {failure === 'corrupt' && <ScoreButton onPress={discardCorrupt}>Discard unreadable drafts</ScoreButton>}
      {failure === 'unavailable' && <Text style={styles.cardSub}>Secure draft storage is unavailable.</Text>}
      {!failure && items?.length === 0 && <Text style={styles.cardSub}>No matches are available for offline scoring with this session.</Text>}
      {items?.map(record => <ScoreButton key={record.fixture.id} onPress={() => select(record.fixture)}>
        {record.fixture.title}{record.fixture.date ? ' · ' + record.fixture.date : ''}
        {record.pending ? ' · pending confirmation' : scoreDraftChanged(record) ? ' · local draft' : ''}
      </ScoreButton>)}
    </>}
    <ScoreButton onPress={retry}>Retry connection</ScoreButton>
    <ScoreButton onPress={signOut}>Sign out</ScoreButton>
  </ScrollView>;
}
