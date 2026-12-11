import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, ScrollView, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from './supabase';

export const automaticFormats = {
  'North & Scotland League': 'north_scotland',
  'Northern Fours': 'northern_fours',
};

const sectionLabels = {
  group_a: 'Group A',
  group_b: 'Group B',
  division_one: 'Division 1',
  division_two: 'Division 2',
  fours: 'Northern Fours',
};

const statusLabels = { raced: 'Raced', absent: 'Absent', withdrawn: 'Withdrawn' };

function Button({ styles, children, onPress, disabled, selected }) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected: !!selected }}
      style={[styles.chip, selected && styles.chipSelected, disabled && { opacity: 0.5 }]}
      disabled={disabled} onPress={onPress}>
      <Text style={styles.chipText}>{children}</Text>
    </TouchableOpacity>
  );
}

function Field({ styles, label, value, onChange, keyboardType = 'default' }) {
  return <>
    <Text style={styles.label}>{label}</Text>
    <TextInput accessibilityLabel={label} style={styles.input} value={value}
      onChangeText={onChange} keyboardType={keyboardType} />
  </>;
}

function useAction() {
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  async function run(action) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      await action(() => mounted.current);
    } catch (error) {
      if (mounted.current) Alert.alert('Could not complete the action', error.message);
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return { busy, run };
}

function ResultLines({ styles, result }) {
  return result.map(row => (
    <View key={row.team_id} style={[styles.rowBetween, { paddingVertical: 5, gap: 12 }]}>
      <Text style={[styles.membershipClub, { flex: 1 }]}>
        {row.position ? `${row.position}. ` : ''}{row.team_name}
      </Text>
      <Text style={styles.cardSub}>
        {row.status === 'raced' ? `${row.race_points} race` : statusLabels[row.status]} · {row.league_points} league
      </Text>
    </View>
  ));
}

function requestId() {
  // An idempotency key identifies a form submission. It grants no access.
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, char => {
    const value = Math.floor(Math.random() * 16);
    return (char === 'x' ? value : (value & 3) | 8).toString(16);
  });
}

export function AutomaticSeason({ styles, season, league, year, canManage, clubs, SearchPicker, onChanged }) {
  const format = automaticFormats[league.name];
  const regional = format === 'north_scotland';
  const [setup, setSetup] = useState(false);
  const [automatic, setAutomatic] = useState(!!season?.automatic);
  const [groupA, setGroupA] = useState(String(season?.group_a_size || 4));
  const [divisionOne, setDivisionOne] = useState(String(season?.division_one_size || 4));
  const [teams, setTeams] = useState([]);
  const [rows, setRows] = useState([]);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(!!season?.automatic);
  const [adjustment, setAdjustment] = useState(null);
  const [history, setHistory] = useState(null);
  const { busy, run } = useAction();

  useEffect(() => {
    if (!season?.automatic) return;
    let current = true;
    supabase.from('automatic_league_standings').select('*').eq('season_id', season.id)
      .order('position').order('team_name').then(({ data, error }) => {
        if (!current) return;
        setRows(data || []);
        setLoadError(error?.message || '');
        setLoading(false);
      });
    return () => { current = false; };
  }, [season?.id, season?.automatic]);

  async function loadRows() {
    if (!season?.automatic) return;
    const { data, error } = await supabase.from('automatic_league_standings').select('*')
      .eq('season_id', season.id).order('position').order('team_name');
    if (error) throw error;
    setRows(data);
    setLoadError('');
  }

  function openSetup() {
    run(async alive => {
      let registered = [];
      if (season) {
        const { data, error } = await supabase.from('standings_teams')
          .select('id,name,club_id').eq('season_id', season.id).order('name');
        if (error) throw error;
        registered = data;
      }
      if (!alive()) return;
      setTeams(registered.length ? registered : [{ name: '', club_id: null }]);
      setSetup(true);
    });
  }

  function saveSetup() {
    run(async alive => {
      const { error } = await supabase.rpc('save_standings_season', {
        p_league: league.id, p_year: year, p_automatic: automatic,
        p_group_a: regional ? Number(groupA) : null,
        p_division_one: regional ? Number(divisionOne) : null,
        p_teams: teams.filter(team => team.name.trim()),
      });
      if (error) throw error;
      if (!alive()) return;
      setSetup(false);
      await onChanged();
    });
  }

  function saveAdjustment() {
    run(async alive => {
      const { error } = await supabase.rpc('adjust_automatic_standings', {
        p_season: season.id, p_team: adjustment.team, p_points: adjustment.points.trim().replace(',', '.'),
        p_reason: adjustment.reason, p_request: adjustment.request,
      });
      if (error) throw error;
      if (!alive()) return;
      setAdjustment(null);
      setHistory(null);
      await loadRows();
    });
  }

  function toggleHistory() {
    if (history) { setHistory(null); return; }
    run(async alive => {
      const { data, error } = await supabase.from('standings_history').select('id,action,details,recorded_at')
        .eq('season_id', season.id).order('id', { ascending: false }).limit(30);
      if (error) throw error;
      if (alive()) setHistory(data);
    });
  }

  return <>
    {canManage && <View style={styles.card}>
      <Text style={styles.cardTag}>{season?.automatic ? 'AUTOMATIC STANDINGS' : 'MANUAL STANDINGS'}</Text>
      {!setup && <Button styles={styles} disabled={busy} onPress={openSetup}>Configure season</Button>}
      {setup && <>
        <View style={styles.rowBetween}>
          <Text style={styles.membershipClub}>Calculate from official results</Text>
          <Switch accessibilityLabel="Calculate from official results" value={automatic} onValueChange={setAutomatic} />
        </View>
        <Text style={styles.cardSub}>
          {regional ? 'Round 1 uses the larger group size. Later rounds award points across both divisions.'
            : 'Points start at the number of registered teams. Race points break ties in the standings.'}
        </Text>
        {regional && <>
          <Field styles={styles} label="Group A size" value={groupA} onChange={setGroupA} keyboardType="number-pad" />
          <Field styles={styles} label="Division 1 size" value={divisionOne} onChange={setDivisionOne} keyboardType="number-pad" />
        </>}
        <Text style={styles.label}>Registered teams</Text>
        {teams.map((team, index) => {
          const updateTeam = patch => setTeams(current => current.map((item, i) => i === index ? { ...item, ...patch } : item));
          return <View key={team.id || index}>
            <Field styles={styles} label={`Team ${index + 1} name`} value={team.name} onChange={name => updateTeam({ name })} />
            <SearchPicker label="Associated club (optional)"
              options={[{ id: 'none', label: 'No club' }, ...clubs.map(club => ({ id: club.id, label: club.name }))]}
              selected={team.club_id || 'none'} onSelect={id => updateTeam({ club_id: id === 'none' ? null : id })} />
            <Button styles={styles} disabled={busy} onPress={() => setTeams(current => current.filter((_, i) => i !== index))}>Remove team</Button>
          </View>;
        })}
        <View style={styles.rolePickRow}>
          <Button styles={styles} disabled={busy || teams.length >= 30} onPress={() => setTeams(current => [...current, { name: '', club_id: null }])}>Add team</Button>
          <Button styles={styles} disabled={busy} onPress={saveSetup}>Save season</Button>
          <Button styles={styles} disabled={busy} onPress={() => setSetup(false)}>Cancel</Button>
        </View>
        <Text style={styles.cardSub}>The season setup is locked once a fixture is assigned or an adjustment is recorded.</Text>
      </>}
      {season?.automatic && <View style={styles.rolePickRow}>
        <Button styles={styles} disabled={busy} onPress={() => run(loadRows)}>Refresh totals</Button>
        <Button styles={styles} disabled={busy} onPress={toggleHistory}>{history ? 'Hide history' : 'Review changes'}</Button>
      </View>}
      {history?.map(item => (
        <View key={item.id} style={{ marginTop: 8 }}>
          <Text style={styles.membershipClub}>{item.action} · {new Date(item.recorded_at).toLocaleString()}</Text>
          {item.details?.reason && <Text style={styles.cardSub}>{item.details.reason}</Text>}
          {item.details?.result?.length > 0 && <ResultLines styles={styles} result={item.details.result} />}
        </View>
      ))}
    </View>}
    {season?.automatic && <View style={styles.card}>
      <Text style={styles.cardTag}>{year} SEASON · {league.name.toUpperCase()}</Text>
      <Text style={styles.cardSub}>{loading ? 'Loading standings…' : loadError || 'Played · Race points · League points'}</Text>
      {rows.map(row => (
        <View key={row.id} style={{ paddingVertical: 8 }}>
          <Text style={styles.membershipClub}>{row.position}. {row.team_name}</Text>
          <Text style={styles.cardSub}>{row.played} played · {row.race_points} race · {row.league_points} league</Text>
          <Text style={styles.cardSub}>
            {row.calculated_points} calculated{row.adjustment_points ? ` · ${row.adjustment_points} adjustment` : ''}
          </Text>
          {canManage && <Button styles={styles} disabled={busy} onPress={() =>
            setAdjustment({ team: row.id, points: '', reason: '', request: requestId() })}>Adjust points</Button>}
          {canManage && adjustment?.team === row.id && <>
            <Field styles={styles} label="Points to add or deduct (e.g. -0.5)" value={adjustment.points}
              onChange={points => setAdjustment({ ...adjustment, points })} />
            <Field styles={styles} label="Adjustment reason" value={adjustment.reason}
              onChange={reason => setAdjustment({ ...adjustment, reason })} />
            <View style={styles.rolePickRow}>
              <Button styles={styles} disabled={busy || !adjustment.points.trim() || adjustment.reason.trim().length < 3}
                onPress={saveAdjustment}>Save adjustment</Button>
              <Button styles={styles} disabled={busy} onPress={() => setAdjustment(null)}>Cancel</Button>
            </View>
          </>}
        </View>
      ))}
      {season.format === 'northern_fours' && rows.length > 1 && rows[0].position === rows[1].position &&
        <Text style={styles.cardSub}>The league recorder must confirm the championship run-off if the leaders remain tied after the final round.</Text>}
    </View>}
  </>;
}

export function AutomaticFixture({ styles, fixture, league, canScore, canConfigure, onPublished }) {
  const [round, setRound] = useState(null);
  const [season, setSeason] = useState(null);
  const [teams, setTeams] = useState([]);
  const [stage, setStage] = useState('');
  const [roundNumber, setRoundNumber] = useState('1');
  const [section, setSection] = useState(automaticFormats[league.name] === 'northern_fours' ? 'fours' : 'group_a');
  const [selected, setSelected] = useState([]);
  const [entries, setEntries] = useState([]);
  const [preview, setPreview] = useState(null);
  const [reason, setReason] = useState('');
  const draftVersion = useRef(0);
  const { busy, run } = useAction();
  const year = new Date(fixture.event_timestamp).getUTCFullYear();

  async function load(alive) {
    const { data: current, error } = await supabase.from('standings_seasons').select('*')
      .eq('league_id', league.id).eq('season_year', year).eq('automatic', true).maybeSingle();
    if (error) throw error;
    if (!alive() || !current) return;
    const [assignment, roster] = await Promise.all([
      supabase.from('standings_rounds').select('*').eq('event_id', fixture.id).maybeSingle(),
      supabase.from('standings_teams').select('id,name').eq('season_id', current.id).order('name'),
    ]);
    if (assignment.error || roster.error) throw assignment.error || roster.error;
    if (!alive()) return;
    setSeason(current);
    setRound(assignment.data);
    setTeams(roster.data);
  }

  useEffect(() => {
    if (year >= 2027) run(load);
  }, [fixture.id, league.id, year]);

  function openEditor() {
    setEntries(round.team_ids.map(teamId => {
      const saved = round.result.find(row => row.team_id === teamId);
      return { team_id: teamId, status: saved?.status || 'raced',
        race_points: String(saved?.race_points ?? ''), finish_order: String(saved?.finish_order ?? '') };
    }));
    setPreview(null);
    setStage('result');
  }

  function editEntry(teamId, changes) {
    draftVersion.current += 1;
    setEntries(current => current.map(entry => entry.team_id === teamId ? { ...entry, ...changes } : entry));
    setPreview(null);
  }

  function saveAssignment() {
    run(async alive => {
      const { error } = await supabase.rpc('configure_standings_fixture', {
        p_event: fixture.id, p_round: Number(roundNumber), p_section: section,
        p_team_ids: section === 'fours' ? teams.map(team => team.id) : selected,
      });
      if (error) throw error;
      if (!alive()) return;
      setStage('');
      await load(alive);
    });
  }

  function officialResult(action) {
    const payload = entries.map(row => ({
      team_id: row.team_id, status: row.status,
      race_points: row.status === 'raced' ? row.race_points.trim().replace(',', '.') || null : null,
      finish_order: row.status === 'raced' ? row.finish_order.trim() || null : null,
    }));
    const submittedVersion = draftVersion.current;
    if (action === 'publish' && preview?.version !== submittedVersion) return;
    run(async alive => {
      if (action === 'preview') {
        const { data, error } = await supabase.rpc('preview_standings_result', { p_event: fixture.id, p_results: payload });
        if (error) throw error;
        if (alive() && draftVersion.current === submittedVersion) setPreview({ version: submittedVersion, result: data });
        return;
      }
      const oldRevision = round.revision;
      const { data, error } = await supabase.rpc('publish_standings_result', {
        p_event: fixture.id, p_revision: oldRevision,
        p_results: action === 'reverse' ? null : payload,
        p_reverse_reason: action === 'reverse' ? reason : null,
      });
      if (error) throw error;
      if (!alive()) return;
      setStage('');
      setReason('');
      await onPublished(action !== 'reverse' && data !== oldRevision);
      await load(alive);
    });
  }

  if (!season) return null;
  const sections = season.format === 'northern_fours' ? ['fours'] :
    Number(roundNumber) === 1 ? ['group_a', 'group_b'] : ['division_one', 'division_two'];
  const needsOrder = round?.section === 'fours' || round?.section?.startsWith('group_');

  return <View style={styles.card}>
    <Text style={styles.cardTag}>{round ? `ROUND ${round.round_number} · ${sectionLabels[round.section]}` : 'AUTOMATIC STANDINGS'}</Text>
    {!round && <Text style={styles.cardSub}>A standings administrator must assign the round and teams before an official result can be published.</Text>}
    {round?.status === 'published' && <ResultLines styles={styles} result={round.result} />}
    {round?.status === 'reversed' && <Text style={styles.cardSub}>The result was cancelled or withdrawn. This fixture contributes no points.</Text>}
    {round?.status === 'unpublished' && <Text style={styles.cardSub}>Live scores do not count towards standings. Publish the agreed official scores here.</Text>}

    {!stage && <View style={styles.rolePickRow}>
      {canConfigure && (!round || round.status === 'unpublished') && <Button styles={styles} disabled={busy} onPress={() => {
        setRoundNumber(String(round?.round_number || 1));
        setSection(round?.section || sections[0]);
        setSelected(round?.team_ids || []);
        setStage('assign');
      }}>{round ? 'Edit round assignment' : 'Assign round and teams'}</Button>}
      {canScore && round && <Button styles={styles} disabled={busy} onPress={openEditor}>
        {round.status === 'published' ? 'Amend official result' : 'Enter official result'}
      </Button>}
      {canScore && round && round.status !== 'reversed' && <Button styles={styles} disabled={busy}
        onPress={() => setStage('reverse')}>Reverse or cancel</Button>}
    </View>}
    {stage === 'assign' && <>
      <Field styles={styles} label="Round number" value={roundNumber} keyboardType="number-pad" onChange={text => {
        setRoundNumber(text);
        if (season.format !== 'northern_fours') {
          setSection(Number(text) === 1 ? 'group_a' : 'division_one');
          setSelected([]);
        }
      }} />
      {season.format === 'north_scotland' && <>
        <View style={styles.rolePickRow}>
          {sections.map(value => <Button key={value} styles={styles} selected={value === section}
            onPress={() => { setSection(value); setSelected([]); }}>{sectionLabels[value]}</Button>)}
        </View>
        <Text style={styles.cardSub}>Select every team assigned to this section, including absent or withdrawn teams.</Text>
        <View style={styles.rolePickRow}>
          {teams.map(team => <Button key={team.id} styles={styles} selected={selected.includes(team.id)}
            onPress={() => setSelected(current => current.includes(team.id) ? current.filter(id => id !== team.id) : [...current, team.id])}>
            {team.name}
          </Button>)}
        </View>
      </>}
      <Button styles={styles} disabled={busy} onPress={saveAssignment}>Save round assignment</Button>
    </>}
    <Modal visible={stage === 'result' && canScore} animationType="slide" presentationStyle="fullScreen"
      onRequestClose={() => { if (!busy) setStage(''); }}>
      <KeyboardAvoidingView style={[styles.container, { flex: 1, paddingTop: Platform.OS === 'ios' ? 54 : 20 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.content} contentContainerStyle={{ paddingBottom: 36 }} keyboardShouldPersistTaps="handled">
          <Text accessibilityRole="header" style={styles.sectionTitle}>Official result</Text>
          <Text style={styles.cardSub}>{fixture.title} · Round {round?.round_number}</Text>
          {entries.map(entry => {
            const name = teams.find(team => team.id === entry.team_id)?.name;
            return <View key={entry.team_id} style={{ paddingVertical: 5 }}>
              <Text style={styles.membershipClub}>{name}</Text>
              <View style={styles.rolePickRow}>
                {Object.entries(statusLabels).map(([status, label]) => (
                  <Button key={status} styles={styles} selected={entry.status === status}
                    onPress={() => editEntry(entry.team_id, { status })}>{label}</Button>
                ))}
              </View>
              {entry.status === 'raced' && <>
                <Field styles={styles} label={`${name} race points`} value={entry.race_points} keyboardType="decimal-pad"
                  onChange={race_points => editEntry(entry.team_id, { race_points })} />
                {needsOrder && <Field styles={styles} label={`${name} official order (only if tied)`} value={entry.finish_order}
                  keyboardType="number-pad" onChange={finish_order => editEntry(entry.team_id, { finish_order })} />}
              </>}
            </View>;
          })}
          <Button styles={styles} disabled={busy} onPress={() => officialResult('preview')}>Preview league points</Button>
          {preview && <>
            <ResultLines styles={styles} result={preview.result} />
            <Button styles={styles} disabled={busy} onPress={() => Alert.alert('Publish official result?',
              'This replaces the fixture’s contribution to the league standings.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Publish', onPress: () => officialResult('publish') },
              ])}>Publish official result</Button>
          </>}
          <Button styles={styles} disabled={busy} onPress={() => setStage('')}>Close editor</Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
    {stage === 'reverse' && <>
      <Field styles={styles} label="Cancellation or withdrawal reason" value={reason} onChange={setReason} />
      <Button styles={styles} disabled={busy || reason.trim().length < 3}
        onPress={() => Alert.alert('Reverse or cancel this result?', 'The fixture and attachments stay in the Match Centre. Its points will be removed.', [
          { text: 'Go back', style: 'cancel' },
          { text: 'Confirm', style: 'destructive', onPress: () => officialResult('reverse') },
        ])}>Confirm reversal</Button>
    </>}
    {!!stage && stage !== 'result' && <Button styles={styles} disabled={busy} onPress={() => setStage('')}>Close editor</Button>}
  </View>;
}
