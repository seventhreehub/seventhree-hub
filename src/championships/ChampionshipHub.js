import {RouteMap} from '../Trackside';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../supabase';
import { dateLabel, dateTimeLabel } from '../displayDates.mjs';
import { fixtureDisplay } from '../../fixtureTimes.mjs';
import { sourceUrl, websiteUrl } from '../resources/links.mjs';
import { currentResults, routeMethods, scheduleStatus } from './model.mjs';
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
      supabase.from('championship_editions').select('*').neq('status','draft').order('starts_on'),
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

function Link({ label, url, styles, ordinary = false }) {
  const address = ordinary ? websiteUrl(url) : sourceUrl(url);
  if (!address) return null;
  return <TouchableOpacity accessibilityRole="link" style={styles.backBtn} onPress={async () => {
    try { await Linking.openURL(address); } catch { Alert.alert('Could not open the original source'); }
  }}><Text style={styles.backBtnText}>{label} ↗</Text></TouchableOpacity>;
}

export function ChampionshipCard({ edition, meetings, events, open, styles }) {
  const eventIds = new Set(meetings.filter(meeting=>meeting.edition_id===edition.id).map(meeting=>meeting.event_id));
  const fixtures = events.filter(event=>eventIds.has(event.id));
  const venues = [...new Set(fixtures.map(event=>event.venue).filter(Boolean))];
  const dates = edition.starts_on===edition.ends_on ? dateLabel(edition.starts_on) :
    dateLabel(edition.starts_on)+' to '+dateLabel(edition.ends_on);
  const status = fixtures.some(event=>event.is_live) ? 'Live' : 'Championship';
  return <TouchableOpacity accessibilityRole="button" style={[styles.card,styles.featureCard,{gap:6}]} onPress={()=>open(edition.id)}>
    <Text style={styles.cardTag}>{status}</Text>
    <Text style={styles.cardTitle}>{edition.name}</Text>
    <Text style={styles.cardSub}>{[dates,venues.join(', ')].filter(Boolean).join(' · ')}</Text>
    <Text style={styles.backBtnText}>Open championship →</Text>
  </TouchableOpacity>;
}

export default function ChampionshipHub({ id, userId, nowMs, close, openFixture, fixtures,
  styles, brand, SearchPicker, onFollowChange, refreshToken }) {
  const [view,setView] = useState('Overview');
  const [edition,setEdition] = useState(null);
  const [data,setData] = useState({});
  const [follow,setFollow] = useState(null);
  const [busy,setBusy] = useState(false);
  const [selected,setSelected] = useState(null);
  const [error,setError] = useState('');
  const [featured,setFeatured] = useState([]);
  const [loading,setLoading] = useState(true);
  const [version,setVersion] = useState(0);
  const refresh = ()=>setVersion(x=>x+1);

  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('championship_editions').select('*').neq('status','draft').eq('id',id).maybeSingle(),
      userId ? supabase.from('championship_follows').select('notify').eq('edition_id',id).maybeSingle() : {data:null},
      ...Object.entries(tableColumns).map(([table,columns])=>supabase.from(table).select(columns).eq('edition_id',id)),
    ]).then(([details,mine,...records]) => {
      if (!active) return;
      setError(details.error || !details.data || records.some(x=>x.error) ? 'Championship details are unavailable.' : '');
      setEdition(details.data);
      setFollow(mine.data);
      setData(Object.fromEntries(Object.keys(tableColumns).map((table,i)=>[table.replace('championship_',''),records[i].data || []])));
      setLoading(false);
    });
    return () => { active = false; };
  }, [id,userId,version,refreshToken]);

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
    return <TouchableOpacity key={m.id} accessibilityRole="button" style={styles.sectionRow} onPress={()=>openFixture(m.fixture)}>
      <Text style={styles.cardTitle}>{m.fixture.title}</Text>
      <Text style={styles.cardSub}>{[m.group_name,m.fixture.venue,scheduleStatus(m,m.fixture,versions.has(m.id),nowMs)].filter(Boolean).join(' · ')}</Text>
      <Text style={styles.cardSub}>{time.track ? 'Track time · '+time.track : time.compact}</Text>
      {!!time.local && <Text style={styles.cardSub}>Your local time · {time.local}</Text>}
      {view==='Schedule' && (data.draws || []).filter(d=>d.meeting_id===m.id)
        .sort((a,b)=>a.riding_number-b.riding_number).map(d=>
          <Text key={d.entry_id} style={styles.cardSub}>No. {d.riding_number} · {entries.get(d.entry_id)}</Text>)}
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
      <View style={[styles.card,styles.featureCard]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{edition.name}</Text>
        <Text style={styles.cardSub}>{edition.season} · {edition.organiser} · {edition.status}</Text>
        <Text style={styles.cardSub}>{edition.starts_on}{edition.ends_on!==edition.starts_on?' to '+edition.ends_on:''}</Text>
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
        {!!edition.entry_deadline && <Text style={styles.cardSub}>Entry deadline · {dateTimeLabel(edition.entry_deadline,undefined,true)}</Text>}
        <Link label="Official entry form" url={edition.entry_url} styles={styles}/>
        {live.length>0 && <Text style={styles.cardTitle}>Live now</Text>}
        {live.map(meetingLink)}
        {next && <Text style={styles.cardTitle}>Next meeting</Text>}{meetingLink(next)}
        {(data.resources || []).map(r=><Link key={r.id} label={r.title+' · '+r.publisher} url={r.url} styles={styles}/>)}
        {featured.filter(post=>post.source_url && (post.match_id && (data.meetings || []).some(m=>m.event_id===post.match_id)
          || post.league_id && post.league_id===edition.league_id || post.club_id && post.club_id===edition.host_club_id))
          .map(post=><Link ordinary={['article','external'].includes(post.format)} key={post.id} label={[post.title,post.attribution].filter(Boolean).join(' · ')} url={post.source_url} styles={styles}/>)}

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
      {view==='Progression' && stages.map((stage,index)=><View key={stage.id} style={{flexDirection:'row',gap:10,alignItems:'stretch'}}>
        <View accessible={false} style={{width:30,alignItems:'center'}}>
          <View style={{minWidth:28,paddingHorizontal:3,paddingVertical:6,borderRadius:10,backgroundColor:brand.orangeSoft,borderWidth:1,borderColor:brand.highlightBorder,alignItems:'center'}}><Text style={{color:brand.accent,fontWeight:'900'}}>{stage.stage_no}</Text></View>
          {index<stages.length-1&&<View style={{width:2,flex:1,backgroundColor:brand.featureBorder}}/>}
        </View>
        <View style={[styles.card,{flex:1,minWidth:0}]}>
        <Text accessibilityRole="header" style={styles.cardTitle}>{stage.title}</Text>
        {matches.filter(m=>m.stage_id===stage.id).map(meetingLink)}
        {(data.routes || []).filter(r=>r.target_stage_id===stage.id).map(r=>{
          const sources = (data.route_sources || []).filter(s=>s.route_id===r.id).map(s=>matches.find(m=>m.id===s.source_meeting_id)?.fixture?.title).filter(Boolean);
          const confirmed = (data.qualifiers || []).filter(q=>q.route_id===r.id);
          return <View key={r.id} style={[styles.sectionRow,{paddingLeft:12,borderLeftWidth:3,borderLeftColor:brand.accent}]}>
            <Text style={styles.cardTitle}>{r.title}</Text>
            <Text style={styles.cardSub}>{routeMethods[r.method]} · {r.places} {r.places===1?'place':'places'}</Text>
            <RouteMap sources={sources} target={stage.title}/>
            <View style={{padding:10,borderRadius:12,backgroundColor:confirmed.length?brand.greenSoft:brand.surfaceElevated}}>
              <Text style={[styles.byline,{color:confirmed.length?brand.green:brand.muted}]}>{confirmed.length ? 'Confirmed · '+confirmed.map(q=>entries.get(q.entry_id)).join(', ') : 'Qualification awaiting confirmation'}</Text>
            </View>
          </View>;
        })}
        </View>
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
          <Text style={styles.byline}>{scheduleStatus(m,m.fixture,!!official,nowMs)}</Text>
          {rows.map(r=><View key={r.entry_id} accessible style={[styles.sectionRow,styles.rowBetween,{flexWrap:'wrap'}]}>
            {r.finishing_position!=null && <Text style={styles.tableNumber}>{r.finishing_position}.</Text>}
            <Text style={[styles.membershipClub,{flexGrow:1,flexBasis:140}]}>{entries.get(r.entry_id)}</Text>
            <Text style={[styles.tablePoints,{flexShrink:1}]}>{r.points==null?r.outcome:r.points+' pts'}</Text>
          </View>)}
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
    </>}
  </View>;
}
