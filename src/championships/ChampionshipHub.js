import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../supabase';
import { fixtureDisplay } from '../../fixtureTimes.mjs';
import { sourceUrl } from '../resources/links.mjs';
import { currentResults, routeMethods, scheduleStatus } from './model.mjs';
import ChampionshipEditor from './ChampionshipEditor';
import ChampionshipDecisions from './ChampionshipDecisions';
import ResultsExports from '../exports/ResultsExports';

const tableColumns = {
  championship_categories:'*', championship_stages:'*', championship_meetings:'*',
  championship_entries:'*', championship_draws:'*', championship_routes:'*', championship_route_sources:'*',
  championship_result_revisions:'id,meeting_id,revision,published_at,edition_id,category_id',
  championship_result_rows:'*', championship_qualifiers:'edition_id,category_id,route_id,target_stage_id,entry_id,confirmed_at',
  championship_resources:'*',
};

export function useChampionshipIndex(enabled, userId, revision) {
  const [index,setIndex] = useState({ owner:null, editions:[], meetings:[] });
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    Promise.all([
      supabase.from('championship_editions').select('*').order('starts_on'),
      supabase.from('championship_meetings').select('id,edition_id,event_id,status'),
    ]).then(([editions, meetings]) => {
      if (current && editions.data && meetings.data) setIndex({owner:userId,editions:editions.data,meetings:meetings.data});
    });
    return () => { current = false; };
  }, [enabled,userId,revision]);
  return index.owner===userId ? index : {editions:[],meetings:[]};
}

export async function pushChampionship(id, noticeKind) {
  await supabase.functions.invoke('send-push-acceptance',{body:{kind:'championship',edition_id:id,notice_kind:noticeKind}});
}

function Link({ label, url, styles }) {
  if (!sourceUrl(url)) return null;
  return <TouchableOpacity accessibilityRole="link" style={styles.backBtn} onPress={async () => {
    try { await Linking.openURL(sourceUrl(url)); } catch { Alert.alert('Could not open the original source'); }
  }}><Text style={styles.backBtnText}>{label} ↗</Text></TouchableOpacity>;
}

export function ChampionshipCards({ editions, meetings, events, open, create, canCreate, styles }) {
  if (!editions.length && !canCreate) return null;
  return <View style={styles.card}>
    <Text style={styles.cardTitle} accessibilityRole="header">Championships</Text>
    {canCreate && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={create}>
      <Text style={styles.backBtnText}>+ Create championship</Text>
    </TouchableOpacity>}
    {editions.map(c => {
      const eventIds = meetings.filter(m=>m.edition_id===c.id).map(m=>m.event_id);
      const fixtures = events.filter(e=>eventIds.includes(e.id));
      const venues = [...new Set(fixtures.map(e=>e.venue).filter(Boolean))];
      return <TouchableOpacity key={c.id} accessibilityRole="button" style={styles.adminMemberBox} onPress={()=>open(c.id)}>
        <Text style={styles.cardTitle}>{c.name}</Text>
        <Text style={styles.cardSub}>{[c.season,c.starts_on===c.ends_on?c.starts_on:c.starts_on+' to '+c.ends_on,venues.join(', ')].filter(Boolean).join(' · ')}</Text>
        <Text style={styles.backBtnText}>{fixtures.some(f=>f.is_live) ? 'Live · Open championship' : (c.status==='draft'?'Draft · Open championship':'Open championship →')}</Text>
      </TouchableOpacity>;
    })}
  </View>;
}

export default function ChampionshipHub({ id, userId, canCreate, startEditing, nowMs, close, openEdition, openFixture, fixtures, clubs, leagues,
  styles, brand, SearchPicker, beginFixture, onFollowChange }) {
  const [view,setView] = useState('Overview');
  const [edition,setEdition] = useState(null);
  const [data,setData] = useState({});
  const [permissions,setPermissions] = useState([]);
  const [follow,setFollow] = useState(null);
  const [busy,setBusy] = useState(false);
  const [editing,setEditing] = useState(id==='new' || startEditing);
  const [selected,setSelected] = useState(null);
  const [error,setError] = useState('');
  const [featured,setFeatured] = useState([]);
  const [loading,setLoading] = useState(id!=='new');
  const [version,setVersion] = useState(0);
  const refresh = ()=>setVersion(x=>x+1);

  useEffect(() => {
    if (id==='new') return;
    let active = true;
    Promise.all([
      supabase.from('championship_editions').select('*').eq('id',id).maybeSingle(),
      userId ? supabase.rpc('championship_permissions',{p_edition:id}) : {data:[]},
      userId ? supabase.from('championship_follows').select('notify').eq('edition_id',id).maybeSingle() : {data:null},
      ...Object.entries(tableColumns).map(([table,columns])=>supabase.from(table).select(columns).eq('edition_id',id)),
    ]).then(([details,grants,mine,...records]) => {
      if (!active) return;
      setError(details.error || !details.data || records.some(x=>x.error) ? 'Championship details are unavailable.' : '');
      setEdition(details.data);
      setPermissions(grants.data || []);
      setFollow(mine.data);
      setData(Object.fromEntries(Object.keys(tableColumns).map((table,i)=>[table.replace('championship_',''),records[i].data || []])));
      setLoading(false);
    });
    return () => { active = false; };
  }, [id,userId,version]);

  const featuredEditionId=edition?.id;
  const featuredEditionStatus=edition?.status;
  useEffect(()=>{
    if (!featuredEditionId || featuredEditionStatus==='draft' || view!=='Overview') return;
    let current=true;
    supabase.rpc('featured_page').then(({data:page})=>{
      if (current) setFeatured(page?.settings?.enabled ? page.posts || [] : []);
    });
    return ()=>{current=false;};
  },[featuredEditionId,featuredEditionStatus,view]);

  async function changeFollow(changes) {
    if (busy) return;
    setBusy(true);
    const query = supabase.from('championship_follows');
    const {error:problem} = await (changes===null ? query.delete().eq('edition_id',id) : follow
      ? query.update(changes).eq('edition_id',id) : query.insert({edition_id:id,...changes}));
    setBusy(false);
    if (problem) Alert.alert('Could not update your championship preferences');
    else { refresh(); onFollowChange?.(); }
  }

  const helpers = { edition, data, permissions, fixtures, clubs, leagues, styles, brand, SearchPicker, refresh };
  if (editing && (id==='new' || edition) && (canCreate || permissions.includes('manage_championships') || permissions.includes('manage_championship_entries'))) {
    return <ChampionshipEditor {...helpers} cancel={()=>id==='new'?close():setEditing(false)} onCreated={openEdition}
      beginFixture={beginFixture}/>;
  }
  const category = data.categories?.find(c=>c.id===selected) || data.categories?.[0];
  const stages = (data.stages || []).filter(s=>s.category_id===category?.id).sort((a,b)=>a.stage_no-b.stage_no);
  const matches = (data.meetings || []).filter(m=>m.category_id===category?.id).map(meeting=>({
    ...meeting, fixture:fixtures.find(f=>f.id===meeting.event_id),
  })).sort((a,b)=>(Date.parse(a.fixture?.event_timestamp)||0)-(Date.parse(b.fixture?.event_timestamp)||0));
  const versions = currentResults(data.result_revisions || []);
  const entries = new Map((data.entries || []).map(entry=>[entry.id, entry.display_name || entry.entry_code]));
  const next = matches.find(m=>m.fixture?.event_timestamp && Date.parse(m.fixture.event_timestamp)>nowMs && m.status==='scheduled');
  const live = matches.filter(m=>m.fixture?.is_live && m.status==='scheduled');
  function meetingLink(m) {
    if (!m?.fixture) return null;
    const time = fixtureDisplay(m.fixture);
    return <TouchableOpacity key={m.id} accessibilityRole="button" style={styles.adminMemberBox} onPress={()=>openFixture(m.fixture)}>
      <Text style={styles.cardTitle}>{m.fixture.title}</Text>
      <Text style={styles.cardSub}>{[m.group_name,m.fixture.venue,scheduleStatus(m,m.fixture,versions.has(m.id),nowMs)].filter(Boolean).join(' · ')}</Text>
      <Text style={styles.cardSub}>{time.track ? 'Track time · '+time.track : time.compact}</Text>
      {!!time.local && <Text style={styles.cardSub}>Your local time · {time.local}</Text>}
    </TouchableOpacity>;
  }
  return <View>
    <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={close}>
      <Text style={styles.backBtnText}>← Back to Match Centre</Text>
    </TouchableOpacity>
    {loading && <ActivityIndicator color={brand.orange} accessibilityLabel="Loading championship"/>}
    {!!error && <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={refresh}>
      <Text style={styles.backBtnText}>{error} Tap to retry.</Text>
    </TouchableOpacity>}
    {edition && <>
      <View style={styles.card}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{edition.name}</Text>
        <Text style={styles.cardSub}>{edition.season} · {edition.organiser} · {edition.status}</Text>
        <Text style={styles.cardSub}>{edition.starts_on}{edition.ends_on!==edition.starts_on?' to '+edition.ends_on:''}</Text>
        {permissions.some(p=>p==='manage_championships'||p==='manage_championship_entries') &&
          <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setEditing(true)}>
            <Text style={styles.backBtnText}>Manage championship</Text>
          </TouchableOpacity>}
        {userId && edition.status==='published' && <View style={{flexDirection:'row',gap:16,flexWrap:'wrap'}}>
          <TouchableOpacity accessibilityRole="button" style={styles.backBtn} disabled={busy}
            onPress={()=>changeFollow(follow?null:{notify:false})}><Text style={styles.backBtnText}>{follow?'Unfollow':'Follow championship'}</Text></TouchableOpacity>
          {follow && <TouchableOpacity accessibilityRole="switch" accessibilityState={{checked:follow.notify}} style={styles.backBtn} disabled={busy}
            onPress={()=>changeFollow({notify:!follow.notify})}><Text style={styles.backBtnText}>{follow.notify?'Alerts on':'Alerts off'}</Text></TouchableOpacity>}
        </View>}
        {(data.categories?.length || 0)>1 && <SearchPicker label="Category" options={data.categories.map(c=>({id:c.id,label:c.title}))}
          selected={category?.id} onSelect={setSelected}/>}
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:6}}>
          {['Overview','Schedule','Progression','Results'].map(label=><TouchableOpacity key={label} accessibilityRole="tab"
            accessibilityState={{selected:view===label}} style={[styles.chip,view===label&&styles.chipSelected]} onPress={()=>setView(label)}>
            <Text style={styles.chipText}>{label}</Text>
          </TouchableOpacity>)}
        </View>
      </View>
      {view==='Overview' && <View style={styles.card}>
        {!!edition.description && <Text style={styles.postBody}>{edition.description}</Text>}
        <Text style={styles.cardSub}>Categories · {(data.categories || []).map(c=>c.title).join(', ') || 'To be confirmed'}</Text>
        {!!edition.entry_deadline && <Text style={styles.cardSub}>Entry deadline · {new Date(edition.entry_deadline).toLocaleString('en-GB')}</Text>}
        <Link label="Official entry form" url={edition.entry_url} styles={styles}/>
        {live.length>0 && <Text style={styles.cardTitle}>Live now</Text>}
        {live.map(meetingLink)}
        {next && <Text style={styles.cardTitle}>Next meeting</Text>}{meetingLink(next)}
        {(data.resources || []).map(r=><Link key={r.id} label={r.title+' · '+r.publisher} url={r.url} styles={styles}/>)}
        {featured.filter(post=>post.source_url && (post.match_id && (data.meetings || []).some(m=>m.event_id===post.match_id)
          || post.league_id && post.league_id===edition.league_id || post.club_id && post.club_id===edition.host_club_id))
          .map(post=><Link key={post.id} label={[post.title,post.attribution].filter(Boolean).join(' · ')} url={post.source_url} styles={styles}/>)}

        {edition.status==='completed' && <TouchableOpacity accessibilityRole="button" onPress={()=>setView('Results')}>
          <Text style={styles.backBtnText}>View confirmed classifications →</Text>
        </TouchableOpacity>}
      </View>}
      {view==='Schedule' && <View style={styles.card}>
        {matches.length ? matches.map(meetingLink) : <Text style={styles.cardSub}>Schedule to be confirmed.</Text>}
      </View>}
      {view==='Schedule' && edition.status!=='draft' && <ResultsExports styles={styles} brand={brand} report={{
        title:edition.name,subtitle:(category?.title || 'Championship')+' · Confirmed riding numbers',
        columns:['Meeting','Number','Entry'],rows:matches.filter(m=>m.status==='scheduled').flatMap(m=>
          (data.draws || []).filter(d=>d.meeting_id===m.id).sort((a,b)=>a.riding_number-b.riding_number)
            .map(d=>[m.fixture?.title || m.group_name || 'Meeting',d.riding_number,entries.get(d.entry_id)])),
        footer:'Confirmed draw',
      }}/>}
      {view==='Progression' && stages.map(stage=><View key={stage.id} style={styles.card}>
        <Text accessibilityRole="header" style={styles.cardTitle}>{stage.stage_no}. {stage.title}</Text>
        {matches.filter(m=>m.stage_id===stage.id).map(meetingLink)}
        {(data.routes || []).filter(r=>r.target_stage_id===stage.id).map(r=>{
          const sources = (data.route_sources || []).filter(s=>s.route_id===r.id).map(s=>matches.find(m=>m.id===s.source_meeting_id)?.fixture?.title).filter(Boolean);
          const confirmed = (data.qualifiers || []).filter(q=>q.route_id===r.id);
          return <View key={r.id} style={styles.adminMemberBox}>
            <Text style={styles.cardTitle}>{r.title}</Text>
            <Text style={styles.cardSub}>{routeMethods[r.method]} · {r.places} {r.places===1?'place':'places'}</Text>
            {!!sources.length && <Text style={styles.cardSub}>From {sources.join(', ')}</Text>}
            <Text style={styles.cardSub}>{confirmed.length ? 'Confirmed · '+confirmed.map(q=>entries.get(q.entry_id)).join(', ') : 'Qualification awaiting confirmation'}</Text>
          </View>;
        })}
      </View>)}
      {view==='Overview' && edition.status==='published' && matches.some(m=>m.status==='scheduled' && m.fixture &&
        stages.some(s=>s.id===m.stage_id && s.kind==='final')) && <ResultsExports styles={styles} brand={brand} report={{
          title:edition.name,subtitle:(category?.title || 'Championship')+' · Finals',columns:['Meeting','Track time','Venue'],
          rows:matches.filter(m=>m.status==='scheduled' && m.fixture && stages.some(s=>s.id===m.stage_id && s.kind==='final'))
            .map(m=>[m.fixture.title,fixtureDisplay(m.fixture).track,m.fixture.venue]),footer:'Track times shown',
        }}/>}
      {view==='Results' && edition.status==='completed' && <ResultsExports styles={styles} brand={brand} report={{
        title:edition.name,subtitle:(category?.title || 'Championship')+' · Confirmed winners',columns:['Meeting','Winner','Points'],
        rows:matches.filter(m=>stages.some(s=>s.id===m.stage_id && s.kind==='final')).flatMap(m=>
          (data.result_rows || []).filter(r=>r.result_id===versions.get(m.id)?.id && r.finishing_position===1)
            .map(r=>[m.fixture?.title || m.group_name || 'Final',entries.get(r.entry_id),r.points])),
        footer:'Official championship classification',
      }}/>}
      {view==='Results' && matches.map(m=>{
        const official=versions.get(m.id);
        const rows=(data.result_rows || []).filter(row=>row.result_id===official?.id)
          .sort((a,b)=>(a.finishing_position ?? 1000)-(b.finishing_position ?? 1000));
        return <View key={m.id} style={styles.card}>
          <Text accessibilityRole="header" style={styles.cardTitle}>{m.fixture?.title || m.group_name || 'Meeting'}</Text>
          <Text style={styles.cardSub}>{scheduleStatus(m,m.fixture,!!official,nowMs)}</Text>
          {rows.map(r=><Text key={r.entry_id} style={styles.postBody}>
            {[r.finishing_position,entries.get(r.entry_id),r.points==null?r.outcome:r.points+' pts'].filter(x=>x!==null).join(' · ')}
          </Text>)}
          {official && <ResultsExports styles={styles} brand={brand} report={{
            title:m.fixture?.title || edition.name,subtitle:'Official championship result · '+(category?.title || edition.season),
            columns:['Position','Entry','Points','Outcome'],rows:rows.map(r=>[r.finishing_position,entries.get(r.entry_id),r.points,r.outcome]),
            footer:'Official result',
          }}/>}
          {m.fixture && <TouchableOpacity accessibilityRole="button" onPress={()=>openFixture(m.fixture)} style={styles.backBtn}>
            <Text style={styles.backBtnText}>Open meeting, scoresheets and reports →</Text>
          </TouchableOpacity>}
        </View>;
      })}
      {((view==='Results' && permissions.includes('publish_championship_results')) ||
        (view==='Progression' && permissions.includes('confirm_championship_progression'))) &&
        <ChampionshipDecisions {...helpers} view={view} matches={matches} versions={versions} entries={entries} notify={pushChampionship}/>}
    </>}
  </View>;
}
