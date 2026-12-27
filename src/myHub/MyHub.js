import TouchableOpacity from '../Action';
import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Alert, Keyboard, Share, Image, Text, TextInput,  View } from 'react-native';
import { useTheme } from '../../theme';
import { Tile, Plot, Numbers, Reveal } from './Performance';
import { HubIcon, ClubBadge, FixtureCard } from '../../HubUI';
import { supabase } from '../../supabase';
import Media from '../safety/Media';

import {
  meanLabel,
  friendlyDay,
  passportSummary,
  viewport,
  directory,
  milliseconds,
  passport,
  personalBests,
  seasonStats,
  timings,
  timingSeries,
  trackKey,
  validDay,
  visits,
} from './model.mjs';
import land from './land';

const empty = [];
const future = [
  ['Training Diary', 'Plan sessions and reflect on training days.', 'calendar'],
  ['Bike setup records', 'Keep gearing and tyre choices by track.', 'settings'],
  ['Achievements and milestones', 'Celebrate new venues and personal milestones.', 'trophy'],
  ['Advanced career statistics', 'Look across seasons with verified results.', 'matches'],
  ['Verified club and track records', 'Subject to official timing standards and consent.', 'clubs'],
  ['Annual season review', 'A personal look back at your racing year.', 'calendar'],
  ['Strava', 'Optional activity imports if API access is approved.', 'pin'],
  ['Apple HealthKit', 'Optional workouts after platform and privacy review.', 'person'],
  ['Android Health Connect', 'Choose which training summaries to connect.', 'person'],
  ['Apple Watch and Wear OS', 'Trackside timing on compatible watches.', 'settings'],
  ['Match-day weather', 'An outlook for the track, subject to coverage.', 'pin'],
];
const human = (s) =>
  s === 'spectator' ? 'Supporter' : s.replaceAll('_', ' ').replace(/^./, (l) => l.toUpperCase());
const seconds = (ms) => (ms / 1000).toFixed(3) + ' s';
function Action({ title, hint, onPress, icon = 'arrow', disabled = false }) {
  const { styles: s, BRAND: b } = useTheme();
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={[
        s.sectionRow,
        {
          minHeight: 50,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          opacity: disabled ? 0.55 : 1,
        },
      ]}
    >
      <HubIcon name={icon} color={b.accent} />
      <View style={{ flex: 1 }}>
        <Text style={s.membershipClub}>{title}</Text>
        {!!hint && <Text style={s.cardSub}>{hint}</Text>}
      </View>
    </TouchableOpacity>
  );
}
function Options({ choices, value, onChange }) {
  const { styles: s } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginVertical: 8 }}>
      {Object.entries(choices).map(([k, label]) => (
        <TouchableOpacity
          key={k}
          accessibilityRole="button"
          accessibilityState={{ selected: k === value }}
          onPress={() => onChange(k)}
          style={[
            s.chip,
            k === value && s.chipSelected,
            { minHeight: 48, justifyContent: 'center', maxWidth: '100%' },
          ]}
        >
          <Text style={s.chipText}>
            {k === value ? '✓ ' : ''}
            {label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
function Summary({ stats }) {
  return (
    <Numbers
      items={[
        [stats.points, 'Points'],
        [stats.meetings, 'Meetings'],
        [meanLabel(stats), 'Per meeting'],
      ]}
    />
  );
}
function Editor({ record, tracks, save, cancel, busy }) {
  const { styles: s } = useTheme();
  const [form, set] = useState(record);
  const [search, query] = useState('');
  const [problem, warn] = useState('');
  const timed = !!timings[record.kind];
  const change = (k, v) => set((f) => ({ ...f, [k]: v }));
  const picked = tracks.find((c) => c.id === form.track);
  const matches = tracks.filter((c) =>
    (c.name + ' ' + c.track_address + ' ' + c.country + ' ' + c.region)
      .toLowerCase()
      .includes(search.toLowerCase()),
  );
  function submit() {
    const ms = timed ? milliseconds(form.time) : null;
    if (!picked || !validDay(form.day) || (timed && !ms))
      return warn(
        'Choose a track, a real date (YYYY-MM-DD) and, for times, positive seconds with up to three decimal places.',
      );
    const { id, revision, track, day, kind, method, context, note } = form;
    save({
      id,
      revision,
      track,
      day,
      kind,
      ...(timed ? { ms, method, context, note: note?.trim() } : {}),
    });
  }
  return (
    <View style={s.card}>
      <Text style={s.cardTitle}>
        {record.id ? 'Edit' : 'Add'} {timed ? 'time' : 'visit'}
      </Text>
      <Text style={s.cardSub}>Private · self-reported</Text>
      {picked ? (
        <Action icon="pin" title={picked.name} hint="Change track" onPress={() => change('track', null)} />
      ) : (
        <>
          <TextInput
            style={s.input}
            accessibilityLabel="Find track"
            value={search}
            placeholder="Club, country or address"
            onChangeText={query}
          />
          {matches.slice(0, 6).map((c) => (
            <Action
              icon="pin"
              key={c.id}
              title={c.name}
              hint={c.track_address}
              onPress={() => {
                Keyboard.dismiss();
                query('');
                change('track', c.id);
              }}
            />
          ))}
          <Text style={s.cardSub}>
            {matches.length > 6
              ? 'Refine your search for more tracks.'
              : matches.length
                ? ''
                : 'No matching tracks.'}
          </Text>
        </>
      )}
      <Options choices={timed ? timings : visits} value={form.kind} onChange={(v) => change('kind', v)} />
      <Text style={s.label}>Track date · YYYY-MM-DD</Text>
      <TextInput
        style={s.input}
        accessibilityLabel="Track date YYYY-MM-DD"
        maxLength={10}
        value={form.day}
        onChangeText={(v) => change('day', v)}
      />
      {timed && (
        <>
          <Text style={s.label}>Time in seconds</Text>
          <TextInput
            accessibilityLabel="Time in seconds"
            keyboardType="decimal-pad"
            style={s.input}
            value={form.time}
            onChangeText={(v) => change('time', v)}
          />
          <Text style={s.label}>Timing method</Text>
          <Options
            choices={{ manual: 'Stopwatch', electronic: 'Electronic', video: 'Video' }}
            value={form.method}
            onChange={(v) => change('method', v)}
          />
          <Options
            choices={{ training: 'Training', competition: 'Competition' }}
            value={form.context}
            onChange={(v) => change('context', v)}
          />
          <TextInput
            style={s.input}
            accessibilityLabel="Optional equipment notes"
            value={form.note || ''}
            maxLength={240}
            placeholder="Bike setup only · no health details"
            onChangeText={(v) => change('note', v)}
          />
        </>
      )}
      {!!problem && (
        <Text accessibilityRole="alert" style={s.notice}>
          {problem}
        </Text>
      )}
      <Action disabled={busy} title={busy ? 'Saving…' : 'Save privately'} onPress={submit} />
      <Action disabled={busy} title="Cancel" onPress={cancel} />
      {!!record.id && (
        <Action
          disabled={busy}
          title="Remove entry"
          onPress={() =>
            Alert.alert('Remove this private entry?', record.day, [
              { text: 'Cancel' },
              { text: 'Remove', style: 'destructive', onPress: () => save(record, true) },
            ])
          }
        />
      )}
    </View>
  );
}

function Passport({ groups, tracks, edit, map, logo, rider }) {
  const { styles: s, BRAND: b } = useTheme();
  const [view, choose] = useState('list');
  const [term, filter] = useState('');
  const [focus, select] = useState(null);
  const [preview, showPreview] = useState(false);
  const [region, area] = useState('');
  const summary = passportSummary(groups);
  const counts = new Map();
  for (const { club } of groups) {
    const label = [club?.country, club?.region].filter(Boolean).join(' · ') || 'Unknown region';
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const matches = (c) =>
    [c?.name, c?.country, c?.region, c?.track_address]
      .join(' ')
      .toLowerCase()
      .includes(term.trim().toLowerCase());
  const visible = groups.filter(
    (g) =>
      matches(g.club) &&
      (!region || [g.club?.country, g.club?.region].filter(Boolean).join(' · ') === region),
  );
  const pins = visible.filter((g) => g.club?.coords);
  const centre = pins.find((g) => g.club.id === focus)?.club || pins[0]?.club;
  const { x, y, zoom } = viewport(centre?.coords, focus ? 12 : region ? 4 : 1);
  const visit = (track) => edit({ kind: rider ? 'raced' : 'spectated', track, day: '' });
  return (
    <>
      <View style={[s.card, s.featureCard]}>
        <Numbers
          items={[
            [groups.length, 'Tracks'],
            [summary.countries, 'Countries'],
            [[...counts.keys()].filter((v) => v.includes(' · ')).length, 'Regions'],
          ]}
        />
        {view !== 'map' && (
          <>
            {' '}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {Object.entries(visits).map(([k, v]) => (
                <Text key={k} style={s.byline}>
                  {v} · {groups.filter((g) => g.entries.some((r) => r.kind === k)).length}
                </Text>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              <View style={{ flexGrow: 1, flexBasis: 130 }}>
                <Action icon="pin" title="Add a visit" onPress={() => visit()} />
              </View>
              <View style={{ flexGrow: 1, flexBasis: 130 }}>
                <Action
                  title={preview ? 'Hide preview' : 'Share preview'}
                  onPress={() => showPreview(!preview)}
                />
              </View>
            </View>
            {preview && (
              <View style={s.card}>
                <Text style={s.cardTag}>PRIVATE PREVIEW</Text>
                <Text style={s.cardTitle}>{summary.message}</Text>
                <Text style={s.cardSub}>Only totals will be shared. No clubs, names or visit dates.</Text>
                <Action
                  title="Share totals…"
                  onPress={() =>
                    Share.share({ message: summary.message }).catch(() => Alert.alert('Sharing unavailable'))
                  }
                />
              </View>
            )}
          </>
        )}{' '}
        <Options
          choices={{ list: 'List', map: 'Map', find: 'Directory' }}
          value={view}
          onChange={(v) => {
            choose(v);
            filter('');
            showPreview(false);
            area('');
            select(null);
          }}
        />
        <TextInput
          style={s.input}
          value={term}
          onChangeText={(v) => {
            filter(v);
            select(null);
          }}
          accessibilityLabel="Search tracks"
          placeholder="Search clubs, regions or countries"
        />
      </View>
      {view === 'map' && (
        <View style={s.card}>
          <Action
            title="Add a visit"
            icon="pin"
            hint={focus ? centre?.name : undefined}
            onPress={() => visit(focus || undefined)}
          />
          <Options
            choices={{
              '': 'World',
              ...Object.fromEntries(
                [...counts].filter(([k]) => k !== 'Unknown region').map(([k, n]) => [k, k + ' · ' + n]),
              ),
            }}
            value={region}
            onChange={(v) => {
              area(v);
              select(null);
            }}
          />
          <View
            style={{
              aspectRatio: 2,
              width: '100%',
              marginVertical: 12,
              overflow: 'hidden',
              backgroundColor: b.surfaceElevated,
              borderRadius: 12,
            }}
          >
            <Image
              source={{ uri: land }}
              accessible={false}
              resizeMode="stretch"
              style={{
                position: 'absolute',
                width: zoom * 100 + '%',
                height: zoom * 100 + '%',
                left: -x + '%',
                top: -y + '%',
              }}
            />
            {pins.map(({ club: c }) => (
              <TouchableOpacity
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={'Select ' + c.name}
                onPress={() => select(focus === c.id ? null : c.id)}
                style={{
                  position: 'absolute',
                  left: ((c.coords.lon + 180) / 3.6) * zoom - x + '%',
                  top: ((90 - c.coords.lat) / 1.8) * zoom - y + '%',
                  marginTop: -24,
                  marginLeft: -24,
                  width: 48,
                  height: 48,
                  justifyContent: 'center',
                  alignItems: 'center',
                }}
              >
                <View
                  style={{
                    height: 13,
                    width: 13,
                    borderRadius: 7,
                    backgroundColor: b.primary,
                    borderWidth: 2,
                    borderColor: '#fff',
                  }}
                />
              </TouchableOpacity>
            ))}
          </View>
          <Text style={s.cardSub}>
            {pins.length} of {visible.length} shown with matching venue coordinates. Select any track below to
            open directions.
          </Text>
          {!!focus && <Action title="Reset zoom" onPress={() => select(null)} />}
          {visible.map(
            ({ club: c }) =>
              c && (
                <Action
                  key={c.id}
                  title={(focus === c.id ? 'Selected · ' : '') + c.name}
                  icon="pin"
                  hint={c.track_address}
                  onPress={() => map(c.track_address, c.coords?.lat, c.coords?.lon)}
                />
              ),
          )}
        </View>
      )}
      {view === 'list' && (
        <Text style={s.cardSub}>{[...counts].map(([n, k]) => n + ' (' + k + ')').join('   /   ')}</Text>
      )}
      {view === 'find'
        ? tracks.filter(matches).map((c) => (
            <View key={c.id} style={s.card}>
              <Text style={s.cardTitle}>{c.name}</Text>
              <Text style={s.cardSub}>{c.track_address}</Text>
              <Action title="Record visit" onPress={() => visit(c.id)} />
              <Action title="Open map" icon="pin" onPress={() => map(c.track_address)} />
            </View>
          ))
        : view === 'list' &&
          visible.map(({ club, entries, first, latest }) => (
            <View style={s.card} key={trackKey(club) || entries[0].track}>
              <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
                {club && <ClubBadge name={club.name} logoUrl={logo(club.id)} size={48} />}
                <View style={{ flex: 1 }}>
                  <Text style={s.cardTitle}>{club?.name || 'Track unavailable'}</Text>
                  <Text style={s.cardSub}>{club?.track_address}</Text>
                </View>
              </View>
              <Text style={s.cardSub}>
                First {friendlyDay(first)} · Latest {friendlyDay(latest)}
              </Text>
              {entries.map((r) =>
                r.verified ? (
                  <Text key={r.id} style={s.byline}>
                    Verified · Raced · {friendlyDay(r.day)}
                  </Text>
                ) : (
                  <Action
                    key={r.id}
                    title={visits[r.kind] + ' · ' + friendlyDay(r.day)}
                    hint="Self-reported · Edit or remove"
                    onPress={() => edit(r)}
                  />
                ),
              )}
            </View>
          ))}
      {!(view === 'find' ? tracks.filter(matches) : visible).length && (
        <Text style={s.cardSub}>
          {term ? 'No matching tracks.' : 'Record a visit or browse the directory to get started.'}
        </Text>
      )}
    </>
  );
}

function BestCard({ g, start }) {
  const { styles: s, BRAND: b } = useTheme();
  const [series, select] = useState('');
  const active = g.methods.has(series) ? series : timingSeries(g.history[0]);
  const choices = Object.fromEntries(
    [...g.methods.keys()].map((k) => [k, k.split(':').map(human).join(' · ')]),
  );
  const history = g.history.filter((r) => timingSeries(r) === active);
  const best = g.methods.get(active);
  return (
    <View style={s.card}>
      <Text style={s.cardTag}>{timings[g.kind]}</Text>
      <Text style={s.cardTitle}>{g.club?.name}</Text>
      {g.methods.size > 1 && <Options choices={choices} value={active} onChange={select} />}
      <Text style={{ fontSize: 40, fontWeight: '900', color: b.accent, fontVariant: ['tabular-nums'] }}>
        {seconds(best)}
      </Text>
      <Text style={s.byline}>Personal best · {choices[active]}</Text>
      {history.length > 1 && (
        <Plot
          time
          rows={[...history]
            .reverse()
            .map((h) => ({ key: h.id, total: h.ms, day: h.day, detail: human(h.method) }))}
        />
      )}
      {history.map((r) => (
        <Action
          key={r.id}
          title={seconds(r.ms) + ' · ' + friendlyDay(r.day)}
          hint={[
            human(r.method),
            r.context,
            r.gain ? seconds(r.gain) + ' faster in this category' : '',
            r.note,
            'Edit or remove',
          ]
            .filter(Boolean)
            .join(' · ')}
          onPress={() => start({ ...r, time: String(r.ms / 1000) })}
        />
      ))}
    </View>
  );
}

export default function MyHub({
  owner,
  guest,
  photos,
  profile,
  memberships,
  clubs,
  events,
  fixtures,
  logo,
  names,
  logos,
  share,
  followed,
  reduced,
  open,
  settings,
  login,
  map,
  zone,
  top,
  refresh,
}) {
  const { styles: s } = useTheme();
  const { BRAND: b } = useTheme();
  const [page, go] = useState('');
  const [response, setData] = useState(null);
  const [counter, reload] = useState(0);
  const key = [owner, counter, refresh].join(':');
  const snapshot = response?.key === key ? response.data : null;
  const error = response?.key === key ? response.error : null;
  const [busy, pending] = useState(false);
  const [form, edit] = useState(null);
  const [year, season] = useState('');
  const [competition, select] = useState('');
  const lock = useRef(false);
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (!owner) return;
    let active = true;
    async function read() {
      try {
        const { data, error } = await supabase.rpc('my_hub', { expected_user: owner });
        if (error || data?.owner !== owner) throw Error();
        if (active) setData({ key, data });
      } catch {
        if (active)
          setData({
            key,
            error: 'Private records unavailable. Check your connection and account access.',
          });
      }
    }
    void read();
    return () => {
      active = false;
    };
  }, [owner, key]);
  const tracks = useMemo(() => directory(clubs, events), [clubs, events]);
  const records = snapshot?.records || empty,
    results = snapshot?.results || empty;
  const seasons = [...new Set(results.map((r) => r.season))].sort().reverse();
  const latest = results.reduce((last, r) => (!last || (r.day || '') > (last.day || '') ? r : last), null);
  const selected = page === 'My Statistics' && seasons.includes(year) ? year : latest?.season;
  const competitions = [...new Set(results.filter((r) => r.season === selected).map((r) => r.competition))];
  const stats = seasonStats(
    results,
    selected,
    page === 'My Statistics' && competitions.includes(competition) ? competition : null,
  );
  const groups = useMemo(() => passport(records, results, tracks), [records, results, tracks]);
  const bests = useMemo(() => personalBests(records, tracks), [records, tracks]);
  const rider = profile?.base_roles?.includes('rider') || memberships.some((m) => m.roles?.includes('rider'));
  function show(p) {
    go(p);
    edit(null);
    top();
  }
  function start(row) {
    edit(row);
    top();
  }
  async function save(item, remove = false) {
    if (lock.current || !mounted.current) return;
    lock.current = true;
    pending(true);
    try {
      const result = await supabase.rpc('save_my_hub', {
        expected_user: owner,
        item,
        remove_item: remove,
      });
      if (!mounted.current) return;
      if (result.error) {
        if (result.error.code === '23505')
          return Alert.alert('Already recorded', 'That visit is already in your passport.');
        if (result.error.code === '54000')
          return Alert.alert('Journal full', 'You can still edit and remove existing entries.');
        if (result.error.code === '22007')
          return Alert.alert('Check date', 'Choose a track and a date no later than today at the track.');
        throw Error();
      }
      edit(null);
      reload((n) => n + 1);
      top();
    } catch {
      if (mounted.current) {
        edit(null);
        setData({ key, error: 'Save could not be confirmed. Reload before trying again.' });
        top();
      }
    } finally {
      lock.current = false;
      if (mounted.current) pending(false);
    }
  }
  const home =
    clubs.find((c) => c.id === profile?.home_club_id) ||
    clubs.find((c) => memberships.some((m) => m.club_id === c.id));
  const followedClubs = clubs.filter((c) => followed.includes(c.id));
  const personalMatch = (m) => (
    <FixtureCard
      key={m.id}
      match={m}
      viewerZone={zone}
      names={names(m)}
      logos={logos(m)}
      onOpen={() => open(m)}
      onShare={() => share(m)}
    />
  );
  const fixturePanel = (
    <View>
      <Action icon="calendar" title="My Fixtures" onPress={() => show('My Fixtures')} />
      {fixtures[0] ? (
        personalMatch(fixtures[0])
      ) : (
        <Text style={s.cardSub}>Follow a club or match for upcoming fixtures.</Text>
      )}
    </View>
  );
  const summary = (
    <View style={[s.card, s.featureCard]}>
      <Text style={s.cardTag}>{selected ? 'LINKED RESULTS · ' + selected : 'LINKED RESULTS'}</Text>
      {page === 'My Statistics' && (
        <>
          <Options
            value={selected}
            choices={Object.fromEntries(seasons.map((y) => [y, y]))}
            onChange={(y) => {
              season(y);
              select('');
            }}
          />
          <Options
            value={competition}
            choices={Object.fromEntries(['', ...competitions].map((n) => [n, n || 'All competitions']))}
            onChange={select}
          />
        </>
      )}
      <Summary stats={stats} />
      <Text style={s.cardSub}>
        Only linked individual championship finishes are included. These figures may cover part of your
        season. A dash means unavailable.
      </Text>
      {!page && <Action icon="trophy" title="My Statistics" onPress={() => show('My Statistics')} />}
    </View>
  );
  const privatePanel = !owner ? null : !snapshot ? (
    <View style={s.card}>
      <Text accessibilityLiveRegion="polite" style={s.cardSub}>
        {error || 'Loading private records…'}
      </Text>
      {!!error && <Action title="Retry" onPress={() => reload((n) => n + 1)} />}
    </View>
  ) : form ? (
    <Editor record={form} tracks={tracks} save={save} busy={busy} cancel={() => edit(null)} />
  ) : page === 'Track Passport' ? (
    <Passport logo={logo} rider={rider} groups={groups} tracks={tracks} map={map} edit={start} />
  ) : page === 'Personal Bests' ? (
    <>
      <View style={s.card}>
        <Text style={s.cardSub}>
          Private, self-reported times. Compare timing methods before drawing conclusions. These are not
          official records.
        </Text>
        <Action
          title="Record a time"
          onPress={() =>
            start({ kind: 'standing', day: '', time: '', method: 'manual', context: 'training' })
          }
        />
      </View>
      {bests.map((g) => (
        <BestCard key={g.history[0].track + g.kind} g={g} start={start} />
      ))}
    </>
  ) : page === 'My Statistics' ? (
    <>
      {summary}
      <View style={s.card}>
        <Text style={s.cardTitle}>Season progression</Text>
        <Plot
          rows={stats.progression.map((r) => ({
            key: r.meeting,
            total: r.total,
            day: r.day,
            detail: r.competition,
          }))}
        />
        {stats.progression.map((r, i) => (
          <View key={r.meeting} style={s.sectionRow}>
            <Text style={s.cardSub}>
              {friendlyDay(r.day)} · {r.competition}
            </Text>
            <Text style={s.byline}>
              {r.points ?? '—'} points{r.total != null ? ' · ' + r.total + ' cumulative' : ''}
            </Text>
            {i > 0 &&
              competition &&
              competitions.includes(competition) &&
              r.day &&
              stats.progression[i - 1].day &&
              r.day !== stats.progression[i - 1].day &&
              r.points != null &&
              stats.progression[i - 1].points != null && (
                <Text style={s.cardSub}>
                  {Number((r.points - stats.progression[i - 1].points).toFixed(3))} pts change from previous
                  meeting
                </Text>
              )}
          </View>
        ))}
        {!stats.meetings && <Text style={s.cardSub}>No linked results for this selection.</Text>}
        <Text style={s.cardSub}>
          Heat wins and points per heat are unavailable without verified heat records.
        </Text>
      </View>
    </>
  ) : !page ? (
    <>
      {(rider || results.length > 0) && summary}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        <Tile
          icon="pin"
          title="Track Passport"
          value={groups.length + ' ' + (groups.length === 1 ? 'track' : 'tracks')}
          detail={
            rider
              ? 'Visits & map'
              : groups.filter((g) => g.entries.some((e) => e.kind === 'spectated')).length +
                ' spectated venues'
          }
          press={() => show('Track Passport')}
        />
        <Tile
          icon="trophy"
          title="Personal Bests"
          value={bests[0] ? seconds(bests[0].methods.get(timingSeries(bests[0].history[0]))) : null}
          detail={
            bests[0]
              ? [
                  bests[0].club?.name,
                  timings[bests[0].kind],
                  human(bests[0].history[0].method),
                  human(bests[0].history[0].context),
                ]
                  .filter(Boolean)
                  .join(' · ')
              : 'Log a lap or race time'
          }
          press={() => show('Personal Bests')}
        />
      </View>
      {!rider && !results.length && (
        <Action title="My Statistics" hint="No linked results" onPress={() => show('My Statistics')} />
      )}
    </>
  ) : null;
  return (
    <Reveal screen={page} reduced={reduced}>
      {!!page ? (
        <>
          <TouchableOpacity
            accessibilityRole="button"
            disabled={busy}
            onPress={() => show('')}
            style={s.backBtn}
          >
            <Text style={s.backBtnText}>← Back to My Hub</Text>
          </TouchableOpacity>
          <Text accessibilityRole="header" style={s.sectionTitle}>
            {page}
          </Text>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text accessibilityRole="header" style={[s.sectionTitle, { flex: 1, marginBottom: 0 }]}>
              My Hub
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Settings and support"
              onPress={() => settings('menu')}
              style={{ height: 48, width: 48, justifyContent: 'center', alignItems: 'center' }}
            >
              <HubIcon name="settings" color={b.accent} />
            </TouchableOpacity>
          </View>
          <View style={[s.card, { marginBottom: 0, borderLeftWidth: 4, borderLeftColor: b.primary }]}>
            {guest ? (
              <>
                <Text style={s.cardTag}>YOUR SEASON • YOUR SPORT</Text>
                <Text style={s.sectionTitle}>From trackside to the start line</Text>
                <Text style={s.postBody}>
                  Follow your clubs, build a private Track Passport and revisit verified results in one place.
                </Text>
                <Action
                  title="Sign in or check registration"
                  hint="Personal features require an eligible account. Registration may be restricted."
                  onPress={login}
                />
              </>
            ) : (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <View
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 32,
                      backgroundColor: b.orangeSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: b.accent, fontWeight: '900', fontSize: 23 }}>
                      {(profile?.full_name || 'Member')
                        .split(' ')
                        .slice(0, 2)
                        .map((n) => n[0])
                        .join('')}
                    </Text>
                    {owner && photos && (
                      <View style={{ position: 'absolute', top: 0, left: 0 }}>
                        <Media avatar purpose="profile" subject={owner} />
                      </View>
                    )}
                  </View>
                  <View style={{ flexGrow: 1, flexBasis: 130 }}>
                    <Text style={{ fontSize: 23, fontWeight: '900', color: b.white }}>
                      {profile?.full_name || 'Member'}
                    </Text>
                    <Text style={s.byline}>{profile?.base_roles?.map(human).join(' · ') || 'Member'}</Text>
                  </View>
                  {home && <ClubBadge name={home.name} logoUrl={logo(home.id)} size={46} />}
                </View>
                {memberships.map((m) => (
                  <Text key={m.id} style={s.cardSub}>
                    {clubs.find((c) => c.id === m.club_id)?.name || 'Club'} ·{' '}
                    {(m.roles || []).map(human).join(' / ')}
                  </Text>
                ))}
                <Action title="Profile and memberships" icon="clubs" onPress={() => settings('profile')} />
              </>
            )}
          </View>
          {!!owner && !rider && (
            <>
              {followedClubs.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 9 }}>
                  <Text style={s.cardTag}>FOLLOWING</Text>
                  {followedClubs.map((c) => (
                    <Text key={c.id} style={s.membershipClub}>
                      {c.name}
                    </Text>
                  ))}
                </View>
              )}
              {fixturePanel}
            </>
          )}
        </>
      )}
      {privatePanel}
      {page === 'My Fixtures' && (
        <View style={s.card}>
          <Text style={s.cardSub}>Upcoming and live matches from your clubs and follows.</Text>
          {fixtures.length === 0 && (
            <Text style={s.postBody}>No upcoming fixtures found. Follow a match in Match Centre.</Text>
          )}
          {fixtures.map(personalMatch)}
        </View>
      )}
      {!page && (
        <>
          {!!owner && rider && fixturePanel}
          <View style={s.card}>
            {process.env.EXPO_PUBLIC_INTERNAL_ROADMAP === '1' && <Action
              title="Training Diary, Achievements and Connected Apps"
              icon="directory"
              hint="Coming soon · Devices and future plans"
              onPress={() => show('Coming soon')}
            />}
            <Action
              title="Settings and support"
              icon="settings"
              hint="Appearance, notifications, privacy and account security"
              onPress={() => settings('menu')}
            />
          </View>
        </>
      )}
      {process.env.EXPO_PUBLIC_INTERNAL_ROADMAP === '1' && page === 'Coming soon' && (
        <>
          <Text style={s.notice}>
            Planned only. No devices are connected and no health data is requested.
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {future.map(([name, text, icon]) => (
              <View key={name} style={[s.card, { flexBasis: 154, flexGrow: 1, gap: 6, marginBottom: 0 }]}>
                <HubIcon name={icon} color={b.accent} />
                <Text style={s.membershipClub}>{name}</Text>
                <Text style={s.cardSub}>{text}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </Reveal>
  );
}
