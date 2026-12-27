import {supabase} from '../../supabase';
import TouchableOpacity from '../Action';
import React, {useEffect, useEffectEvent, useRef, useState} from 'react';
import {randomUUID} from 'expo-crypto';
import {ActivityIndicator, Alert, Switch, Text, TextInput,  View} from 'react-native';
import {useTheme} from '../../theme';
import {authorizeScoring, sendScoreRequest} from './scoreAccess';
import {scoreVault} from './scoreVault';
import {
  CorruptScoreDraftsError, newScoreDraft, offlineScoreAllowed, sameScoreRevision, scoreAction,
  scoreDraftChanged, scoringIdentity, submitScoreDraft, renewableSubmission,
} from './drafts.mjs';

const messages = {
  offline: 'Offline. Edits stay on this device.',
  unavailable: 'Scoring access could not be checked. Try again when the service is available.',
  denied: 'This account or session no longer has scoring access. The draft is locked.',
  expired: 'Offline scoring access has expired. Reconnect to recover the draft.',
  corrupt: 'This device could not read its saved scoring drafts.',
  storage: 'Secure draft storage is unavailable or full. Unconfirmed changes may be lost if you close the app.',
  conflict: 'The server score or fixture has changed. Review your draft here and the current score in the match details before discarding it. Saving is paused.',
  manager: 'Only a fixture manager can correct or reopen a final result.',
  pending: 'Save not confirmed. Retry the same submission when connected.',
  confirmedOnServer: 'The server confirmed this score. Retry confirmation to clear the saved copy on this device.',
};

export function ScoreButton({children, onPress, disabled, primary}) {
  const {styles} = useTheme();
  return <TouchableOpacity accessibilityRole="button" accessibilityState={{disabled: !!disabled}} disabled={disabled}
    style={[primary ? styles.primaryBtn : styles.backBtn, disabled && {opacity: 0.5}]} onPress={onPress}>
    <Text style={primary ? styles.primaryBtnText : styles.backBtnText}>{children}</Text>
  </TouchableOpacity>;
}

export function MatchScoreEditor({id, session, editing, offlineOnly, connection, onSaved, onClose}) {
  const {styles} = useTheme();
  const identity = scoringIdentity(session);
  const activeScope = identity && identity.owner + '/' + identity.sessionId + '/' + id;
  const [record, setRecord] = useState(null);
  const [status, setStatus] = useState('checking');
  const [detail, setDetail] = useState('');
  const [busy, setBusy] = useState(false);
  const [localState, markLocal] = useState('');
  const current = useRef(null);
  const life = useRef(null);
  const write = useRef(0);
  const reads = useRef(0);
  const inFlight = useRef(false);
  const latestSession = useRef(session);
  useEffect(() => { latestSession.current = session; }, [session]);

  function show(value) {
    current.current = value;
    setRecord(value);
  }

  async function load(operation) {
    const read = ++reads.current;
    const active = () => life.current === operation && read === reads.current;
    try {
      await Promise.resolve();
      if (!active()) return;
      if (!identity) { show(null); setStatus('denied'); return; }
      setStatus('checking');
      setDetail('');
      markLocal('');
      show(null);
      const stored = (await scoreVault.list(identity.owner)).find(value => value.fixture.id === id);
      if (!active()) return;
      const check = offlineOnly ? {state: 'offline'} : await authorizeScoring(latestSession.current, id);
      if (!active()) return;
      if (check.state === 'denied') {
        show(null);
        setStatus('denied');
        await scoreVault.revokeOffline(identity.owner, id).catch(() => {});
        return;
      }
      if (check.state !== 'ready') {
        show(check.state === 'offline' && stored && offlineScoreAllowed(stored, identity) ? stored : null);
        setStatus(check.state);
        return;
      }
      const restored = await scoreVault.authorize(newScoreDraft(identity, check.fixture, check.manager));
      // A changed revision can be due to this device's earlier commit. Only
      // a pending request may ask the server to check its original receipt.
      const conflict = !restored.pending && !sameScoreRevision(restored, check.fixture);
      if (active()) {
        show(restored);
        setStatus(conflict ? 'conflict' : 'ready');
        markLocal('stored');
      }
    } catch (error) {
      if (active() && current.current === null) setStatus(error instanceof CorruptScoreDraftsError ? 'corrupt' : 'storage');
    }
  }

  const loadForScope = useEffectEvent(load);
  useEffect(() => {
    const operation = {};
    life.current = operation;
    const scheduled = setTimeout(() => { void loadForScope(operation); }, 0);
    return () => { clearTimeout(scheduled); life.current = null; };
  }, [activeScope, editing, offlineOnly]);

  function change(values) {
    if (!current.current || current.current.pending || inFlight.current) return;
    if (!offlineScoreAllowed(current.current, identity)) { show(null); setStatus('expired'); return; }
    const next = {...current.current, fields: {...current.current.fields, ...values}};
    show(next);
    const ticket = ++write.current;
    const operation = life.current;
    markLocal('writing');
    scoreVault.put(next).then(
      () => { if (life.current === operation && ticket === write.current) markLocal('stored'); },
      () => { if (life.current === operation && ticket === write.current) markLocal('error'); },
    );
  }

  async function submit() {
    const value = current.current;
    if (!value || offlineOnly || inFlight.current) return;
    inFlight.current = true;
    const operation = life.current;
    const captured = latestSession.current;
    setBusy(true);
    setDetail('');
    try {
      const outcome = await submitScoreDraft({
        record: value, identity: scoringIdentity(captured),
        ...renewableSubmission({
          session:captured, current:()=>life.current === operation ? latestSession.current : null,
          check:active=>authorizeScoring(active,id), send:sendScoreRequest,
          renew:async previous=>{
            const {data,error}=await supabase.auth.getSession();
            if (error) throw error;
            if (data.session?.access_token !== previous.access_token) return data.session;
            const refreshed=await supabase.auth.refreshSession();
            if (refreshed.error) throw refreshed.error;
            return refreshed.data.session;
          },
        }),
        vault: scoreVault, makeId: randomUUID,
        stillActive: () => life.current === operation && scoringIdentity(latestSession.current)?.sessionId === identity.sessionId,
      });
      if (life.current !== operation) return;
      show(outcome.record);
      setStatus(outcome.state);
      setDetail(outcome.detail || '');
      if (outcome.data) onSaved?.(outcome.data, value.fields, outcome.state === 'confirmed');
    } catch {
      if (life.current === operation) markLocal('error');
    } finally {
      if (life.current === operation) setBusy(false);
      inFlight.current = false;
    }
  }

  function confirmSubmit() {
    if (!record || record.pending) { void submit(); return; }
    if (record.fields.riderName.trim() || record.fields.riderPoints.trim()) {
      Alert.alert('Add the rider first', 'Add the rider score or clear the two rider fields before saving.');
      return;
    }
    const action = scoreAction(record);
    if (action === 'save') { void submit(); return; }
    if (action !== 'publish' && !record.lease?.manager) {
      Alert.alert('Fixture manager required', messages.manager);
      return;
    }
    const title = {publish: 'Publish final result?', correct: 'Correct final result?', reopen: 'Reopen match?'}[action];
    Alert.alert(title, action === 'publish' ? 'This makes the score official when the server confirms it.'
      : 'Your decision and reason will be recorded on the server.', [
      {text: 'Cancel', style: 'cancel'}, {text: 'Confirm', onPress: submit},
    ]);
  }

  function discard() {
    Alert.alert(status === 'corrupt' ? 'Discard unreadable scoring drafts?' : 'Discard this local draft?',
      record?.pending ? 'The server may already have saved this submission. Discarding this copy will not undo a server result.'
        : 'This removes the saved edits from this device.', [
        {text: 'Keep', style: 'cancel'},
        {text: 'Discard', style: 'destructive', onPress: async () => {
          try {
            if (status === 'corrupt') await scoreVault.discardCorrupt(identity.owner);
            else await scoreVault.discard(identity.owner, id);
            show(null);
            onClose?.();
          } catch { markLocal('error'); }
        }},
      ]);
  }

  if (!editing) return null;
  const localLabel = localState === 'error' ? messages.storage : localState === 'writing' ? 'Saving draft on this device…'
    : record?.pending ? 'Pending server confirmation' : record && scoreDraftChanged(record) ? 'Local draft · saved on this device'
      : record ? 'Server score at last check' : '';
  const readOnly = busy || !!record?.pending || status === 'conflict';
  return <View style={[styles.card, styles.cardHighlight]}>
    <Text style={styles.cardTag}>LIVE SCORES & POST-MATCH REPORT</Text>
    {(offlineOnly || connection === 'offline') && status !== 'offline' &&
      <Text style={styles.cardSub}>Offline. The server score may have changed.</Text>}
    {!!localLabel && <Text accessibilityLiveRegion="polite" style={styles.notice}>{localLabel}</Text>}
    {!!messages[status] && <Text accessibilityLiveRegion="polite" style={styles.cardSub}>{messages[status]}</Text>}
    {!!detail && <Text accessibilityLiveRegion="polite" style={styles.cardSub}>{detail}</Text>}
    {status === 'checking' && <ActivityIndicator />}
    {status === 'corrupt' && <ScoreButton onPress={discard}>Discard unreadable drafts</ScoreButton>}
    {!record && status === 'offline' && <Text style={styles.cardSub}>Reconnect to confirm account and fixture access before opening a draft.</Text>}
    {!record && !offlineOnly && ['offline', 'unavailable', 'storage', 'expired'].includes(status) &&
      <ScoreButton onPress={()=>{setStatus('checking');void load(life.current);}}>Check scoring access again</ScoreButton>}
    {!!record && <>
      <ScoreFields record={record} disabled={readOnly} change={change} />
      {!offlineOnly && status !== 'conflict' &&
        <ScoreButton primary disabled={busy} onPress={confirmSubmit}>
          {busy ? 'Checking access and saving…' : record.pending ? 'Retry pending save' : 'Save score and report to server'}
        </ScoreButton>}
      {!!(record.pending || scoreDraftChanged(record)) && <ScoreButton disabled={busy} onPress={discard}>Discard local draft</ScoreButton>}
    </>}
    <ScoreButton disabled={busy} onPress={onClose}>Close score editor</ScoreButton>
  </View>;
}

function ScoreFields({record, disabled, change}) {
  const {styles, BRAND, mode} = useTheme();
  const fields = record.fields;
  function addRider() {
    const rider = fields.riderName.trim();
    const raw = fields.riderPoints.trim();
    const points = Number(raw);
    if (!rider || !/^-?\d+$/.test(raw) || !Number.isSafeInteger(points) || Math.abs(points) > 999999999999999) {
      Alert.alert('Check rider score', 'Enter a rider name and whole-number points.');
      return;
    }
    const existing = fields.riders.find(entry => entry.rider.trim().toLowerCase() === rider.toLowerCase());
    if (!existing && fields.riders.length >= 200) { Alert.alert('Rider limit reached'); return; }
    const riders = fields.riders.filter(entry => entry !== existing);
    change({riders: [...riders, {rider: existing?.rider || rider, points}].sort((a, b) => b.points - a.points),
      riderName: '', riderPoints: ''});
  }
  function adjust(index, delta) {
    const riders = fields.riders.map((entry, i) => i === index
      ? {...entry, points: Math.min(999999999999999, Math.max(0, entry.points + delta))} : entry);
    change({riders: riders.sort((a, b) => b.points - a.points)});
  }
  return <>
    {record.formerlyFinal && record.lease?.manager &&
      <TextInput editable={!disabled} accessibilityLabel="Reason for correcting or reopening the result"
        placeholder="Reason for correction or reopening (no private details)" value={fields.reason}
        onChangeText={reason => change({reason})} maxLength={500} style={styles.input} />}
    <View style={[styles.settingSwitchRow, {borderTopWidth: 0}]}>
      <View style={{flex: 1}}>
        <Text style={styles.membershipClub}>Match currently live</Text>
        <Text style={styles.cardSub}>A live score is provisional. Changes appear in Match Centre after a server save.</Text>
      </View>
      <Switch accessibilityLabel="Match currently live" value={fields.live} disabled={disabled}
        onValueChange={live => change({live})} trackColor={{false: BRAND.switchOff, true: BRAND.solidGreen}} thumbColor={BRAND.onSolid} />
    </View>
    <Text style={styles.label}>Scoring mode</Text>
    <View style={styles.rolePickRow}>
      {[['team', 'Team score'], ['individual', 'Individual riders']].map(([key, label]) =>
        <TouchableOpacity key={key} accessibilityRole="radio" accessibilityState={{checked: fields.mode === key, disabled}}
          disabled={disabled} style={[styles.chip, fields.mode === key && styles.chipSelected]} onPress={() => change({mode: key})}>
          <Text style={styles.chipText}>{label}</Text>
        </TouchableOpacity>)}
    </View>
    <Text style={styles.label}>{fields.mode === 'team' ? 'Live or final team score' : 'Headline summary (optional)'}</Text>
    <TextInput keyboardAppearance={mode} style={[styles.input, styles.resultInput]} accessibilityLabel="Score summary" placeholder="e.g. Club A 54 — 46 Club B"
      placeholderTextColor={BRAND.muted} value={fields.summary} editable={!disabled} maxLength={500}
      onChangeText={summary => change({summary})} />
    {fields.mode === 'individual' && <View style={styles.adminMemberBox}>
      <Text style={styles.cardTag}>INDIVIDUAL RIDER SCORES</Text>
      <View style={{flexDirection: 'row', flexWrap:'wrap', gap: 8}}>
        <TextInput style={[styles.input, {flexGrow:2, flexBasis:142}]} accessibilityLabel="Rider name" placeholder="Rider name"
          editable={!disabled} maxLength={120} value={fields.riderName} onChangeText={riderName => change({riderName})} />
        <TextInput style={[styles.input, styles.resultInput, {flexGrow:1,flexBasis:84}]} accessibilityLabel="Rider points" placeholder="Pts" keyboardType="numeric"
          editable={!disabled} maxLength={16} value={fields.riderPoints} onChangeText={riderPoints => change({riderPoints})} />
      </View>
      <ScoreButton disabled={disabled} onPress={addRider}>Add or update rider</ScoreButton>
      {fields.riders.map((entry, index) => <View key={entry.rider} style={[styles.rowBetween,{flexWrap:'wrap'}]}>
        <Text style={[styles.membershipClub, {flexShrink: 1}]}>{entry.rider} · {entry.points}</Text>
        <View style={styles.rolePickRow}>
          <ScoreButton disabled={disabled} onPress={() => adjust(index, -1)}>−1</ScoreButton>
          <ScoreButton disabled={disabled} onPress={() => adjust(index, 1)}>+1</ScoreButton>
          <ScoreButton disabled={disabled} onPress={() => change({riders: fields.riders.filter((_, i) => i !== index)})}>Remove</ScoreButton>
        </View>
      </View>)}
    </View>}
    <Text style={styles.label}>Match report</Text>
    <TextInput keyboardAppearance={mode} style={[styles.input, {minHeight: 100, textAlignVertical: 'top'}]}
      accessibilityLabel="Match report" placeholder="Write the match summary, top scorers or heat highlights"
      placeholderTextColor={BRAND.muted} multiline editable={!disabled} maxLength={12000}
      value={fields.report} onChangeText={report => change({report})} />
  </>;
}
