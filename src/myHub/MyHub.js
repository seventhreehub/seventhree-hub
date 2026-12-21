import React, { useEffect, useMemo, useState, useRef } from 'react';
import { Alert, Image, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useTheme } from '../../theme';
import { HubIcon } from '../../HubUI';
import { supabase } from '../../supabase';
import Media from '../safety/Media';
import { fixtureDisplay } from '../../fixtureTimes.mjs';
import {
  directory,
  milliseconds,
  passport,
  personalBests,
  seasonStats,
  timings,
  trackKey,
  validDay,
  visits,
} from './model.mjs';
import land from './land';

const future = {
  'Training Diary': 'Plan sessions and keep bike setup notes alongside them.',
  Achievements: 'Mark milestones and look back at your season in an annual summary.',
  'Advanced career statistics': 'Compare seasons when more historic records can be verified.',
  'Club and track records': 'Club verification will need agreed timing standards and permission.',
  Strava: 'Optional activity import, subject to API access and approval.',
  'Apple HealthKit and Android Health Connect':
    'Optional training summaries after platform and privacy review.',
  'Apple Watch and Wear OS': 'Trackside timing on supported watches, subject to feasibility.',
};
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
  const { styles: s } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, marginVertical: 12 }}>
      {[
        [stats.points, 'Points'],
        [stats.meetings, 'Meetings'],
        [stats.average, 'Per meeting'],
      ].map(([n, label]) => (
        <View key={label} accessible accessibilityLabel={label + ', ' + (n ?? 'Unavailable')}>
          <Text style={[s.sectionTitle, { marginBottom: 0 }]}>{n ?? '—'}</Text>
          <Text style={s.cardSub}>{label}</Text>
        </View>
      ))}
    </View>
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
        <Action
          icon="pin"
          title={picked.name}
          hint="Change track"
          onPress={() => change('track', null)}
        />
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
              onPress={() => change('track', c.id)}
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
      <Options
        choices={timed ? timings : visits}
        value={form.kind}
        onChange={(v) => change('kind', v)}
      />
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

function Passport({ groups, tracks, edit, map }) {
  const { styles: s, BRAND: b } = useTheme();
  const [view, choose] = useState('list');
  const [term, filter] = useState('');
  const [focus, select] = useState(null);
  const counts = new Map(),
    countries = new Map();
  for (const { club } of groups) {
    const country = club?.country || 'Unknown country';
    countries.set(country, (countries.get(country) || 0) + 1);
    const label = [club?.country, club?.region].filter(Boolean).join(' · ') || 'Unknown region';
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const matches = (c) =>
    [c?.name, c?.country, c?.region, c?.track_address]
      .join(' ')
      .toLowerCase()
      .includes(term.trim().toLowerCase());
  const visible = groups.filter((g) => matches(g.club));
  const pins = visible.filter((g) => g.club?.coords);
  const visit = (track) => edit({ kind: 'raced', track, day: '' });
  return (
    <>
      <View style={[s.card, s.featureCard]}>
        <Text style={s.cardTitle}>
          {groups.length} distinct {groups.length === 1 ? 'track' : 'tracks'}
        </Text>
        {!!countries.size && (
          <Text style={s.byline}>{[...countries].map(([c, n]) => c + ' (' + n + ')').join(' · ')}</Text>
        )}
        {[...counts].map(([label, n]) => (
          <Text style={s.cardSub} key={label}>
            {label} · {n}
          </Text>
        ))}
        <Action icon="pin" title="Add a visit" onPress={() => visit()} />
        <Options
          choices={{ list: 'List', map: 'Map', find: 'Directory' }}
          value={view}
          onChange={choose}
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
          <Text style={s.cardTitle}>Visited tracks</Text>
          <View style={{ aspectRatio: 2, width: '100%', marginVertical: 12 }}>
            <Image source={{ uri: land }} accessible={false} style={{ width: '100%', height: '100%' }} />
            {pins.map(({ club: c }) => (
              <TouchableOpacity
                key={c.id}
                accessibilityRole="button"
                accessibilityLabel={'Select ' + c.name}
                onPress={() => select(c.id)}
                style={{
                  position: 'absolute',
                  left: (c.coords.lon + 180) / 3.6 + '%',
                  top: (90 - c.coords.lat) / 1.8 + '%',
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
            {pins.length} of {visible.length} shown with matching venue coordinates. Select any track
            below to open directions.
          </Text>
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
              <Text style={s.cardTitle}>{club?.name || 'Track unavailable'}</Text>
              <Text style={s.cardSub}>
                First {first} · Latest {latest}
              </Text>
              {entries.map((r) =>
                r.verified ? (
                  <Text key={r.id} style={s.byline}>
                    Verified · Raced · {r.day}
                  </Text>
                ) : (
                  <Action
                    key={r.id}
                    title={visits[r.kind] + ' · ' + r.day}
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

export default function MyHub({
  owner,
  guest,
  photos,
  profile,
  memberships,
  clubs,
  events,
  fixtures,
  open,
  settings,
  login,
  map,
  zone,
  top,
  refresh,
}) {
  const { styles: s } = useTheme();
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
  const records = snapshot?.records || [],
    results = snapshot?.results || [];
  const seasons = [...new Set(results.map((r) => r.season))].sort().reverse();
  const latest = results.reduce((last, r) => (!last || r.day > last.day ? r : last), null);
  const selected = seasons.includes(year) ? year : latest?.season;
  const competitions = [
    ...new Set(results.filter((r) => r.season === selected).map((r) => r.competition)),
  ];
  const stats = seasonStats(
    results,
    selected,
    page === 'My Statistics' && competitions.includes(competition) ? competition : null,
  );
  const groups = passport(records, results, tracks);
  const bests = personalBests(records, tracks);
  const rider =
    profile?.base_roles?.includes('rider') || memberships.some((m) => m.roles?.includes('rider'));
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
        if (result.error.message === 'Check track and visit date')
          return Alert.alert(
            'Check date',
            'Choose a track and a date no later than today at the track.',
          );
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
  const summary = (
    <View style={[s.card, s.featureCard]}>
      <Text style={s.cardTag}>{selected ? 'SEASON · ' + selected : 'SEASON OVERVIEW'}</Text>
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
        Linked individual championship finishes only. A dash means unavailable.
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
    <Passport groups={groups} tracks={tracks} map={map} edit={start} />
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
        <View key={g.club?.id + g.kind} style={s.card}>
          <Text style={s.cardTag}>{timings[g.kind]}</Text>
          <Text style={s.cardTitle}>{g.club?.name}</Text>
          <Text style={s.sectionTitle}>{seconds(g.best)}</Text>
          {g.history.map((r) => (
            <Action
              key={r.id}
              title={seconds(r.ms) + ' · ' + r.day}
              hint={[
                human(r.method),
                r.context,
                r.gain ? seconds(r.gain) + ' faster than previous best' : '',
                r.note,
                'Edit or remove',
              ]
                .filter(Boolean)
                .join(' · ')}
              onPress={() => start({ ...r, time: String(r.ms / 1000) })}
            />
          ))}
        </View>
      ))}
    </>
  ) : page === 'My Statistics' ? (
    <>
      {summary}
      <View style={s.card}>
        <Text style={s.cardTitle}>Season progression</Text>
        {stats.progression.map((r) => (
          <View key={r.meeting} style={s.sectionRow}>
            <Text style={s.cardSub}>
              {r.day || 'Date unavailable'} · {r.competition}
            </Text>
            <Text style={s.byline}>
              {r.points ?? '—'} points{r.total != null ? ' · ' + r.total + ' cumulative' : ''}
            </Text>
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
      <View style={s.card}>
        {!rider && !results.length && (
          <Action
            icon="trophy"
            title="My Statistics"
            hint="No linked results"
            onPress={() => show('My Statistics')}
          />
        )}
        <Action
          icon="pin"
          title="Track Passport"
          hint={
            groups.length +
            ' distinct ' +
            (groups.length === 1 ? 'track' : 'tracks') +
            ' · Visits and map'
          }
          onPress={() => show('Track Passport')}
        />
        <Action
          icon="trophy"
          title="Personal Bests"
          hint={
            bests.length
              ? bests.length + ' personal ' + (bests.length === 1 ? 'best' : 'bests')
              : 'Record private lap and race times'
          }
          onPress={() => show('Personal Bests')}
        />
      </View>
    </>
  ) : null;
  return (
    <View style={{ width: '100%', maxWidth: 720, alignSelf: 'center', gap: 8 }}>
      {!!page && <Action title="Back to My Hub" disabled={busy} onPress={() => show('')} />}
      <Text accessibilityRole="header" style={s.sectionTitle}>
        {page || 'My Hub'}
      </Text>
      {!page && (
        <View style={s.card}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {owner && photos && <Media avatar purpose="profile" subject={owner} />}
            <View style={{ flex: 1 }}>
              <Text style={s.cardTitle}>
                {guest ? 'Explore My Hub' : profile?.full_name || 'Member'}
              </Text>
            </View>
          </View>
          {guest ? (
            <Action
              title="Sign in or check registration"
              hint="Private statistics, visits and times require an eligible account. Registration may be restricted."
              onPress={login}
            />
          ) : (
            <>
              <Text style={s.byline}>{profile?.base_roles?.map(human).join(' · ') || 'Member'}</Text>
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
      )}
      {!page && owner && !rider && (
        <Action
          icon="calendar"
          title="My Fixtures"
          hint="Followed matches and clubs"
          onPress={() => show('My Fixtures')}
        />
      )}
      {privatePanel}
      {page === 'My Fixtures' && (
        <View style={s.card}>
          <Text style={s.cardSub}>Upcoming and live matches from your clubs and follows.</Text>
          {fixtures.length === 0 && (
            <Text style={s.postBody}>No upcoming fixtures found. Follow a match in Match Centre.</Text>
          )}
          {fixtures.map((m) => (
            <Action
              key={m.id}
              icon="calendar"
              title={m.title}
              hint={(m.is_live ? 'Live · provisional · ' : '') + fixtureDisplay(m, zone).compact}
              onPress={() => open(m)}
            />
          ))}
        </View>
      )}
      {!page && (
        <>
          <View style={s.card}>
            {!!owner && rider && (
              <Action
                icon="calendar"
                title="My Fixtures"
                hint={fixtures[0]?.title || 'Clubs and followed matches'}
                onPress={() => show('My Fixtures')}
              />
            )}
            <Action
              title="Training Diary, Achievements and Connected Apps"
              icon="directory"
              hint="Coming soon · Devices and future plans"
              onPress={() => show('Coming soon')}
            />
            <Action
              title="Settings and support"
              icon="settings"
              hint="Appearance, notifications, privacy and account security"
              onPress={() => settings('menu')}
            />
          </View>
        </>
      )}
      {page === 'Coming soon' && (
        <>
          <Text style={s.notice}>
            Planned only. No devices are connected and no health data is requested.
          </Text>
          {Object.entries(future).map(([name, text]) => (
            <View key={name} style={s.card}>
              <Text style={s.cardTitle}>{name}</Text>
              <Text style={s.cardSub}>{text}</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}
