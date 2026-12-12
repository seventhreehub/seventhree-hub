import React, { useEffect, useState } from 'react';
import CalendarField, { CalendarTimeField } from '../CalendarField';
import { dateLabel } from '../displayDates.mjs';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../supabase';
import { optionalDate, sourceUrl } from '../resources/links.mjs';
import { categoryProgress, toggleChoice, routeMethods, templates } from './model.mjs';

const kinds = {qualifier:'Qualifier', preliminary:'Preliminary', quarter_final:'Quarter-final', semi_final:'Semi-final',
  final:'Final', consolation:'Consolation final', run_off:'Run-off', custom:'Custom'};
const scoringModes = {manual:'Manual official result',fixture_individual:'Individual fixture scoring',fixture_team:'Team fixture scoring'};
const entryStates = {entered:'Entered',seeded:'Seeded',reserve:'Reserve',withdrawn:'Withdrawn',replaced:'Replaced'};
const pages = ['Details','Categories','Stages','Schedule','Entries & draws','Preview'];
const pageTitle = {Details:'Championship details',Categories:'Competition categories',Stages:'Competition format',
  Schedule:'Dates and venues','Entries & draws':'Entries, qualification and draws',Preview:'Review and publish'};
const asOptions = object => Object.entries(object).map(([id,label])=>({id,label}));

export default function ChampionshipEditor({ edition, data, permissions, fixtures, clubs, leagues, styles, brand,
  SearchPicker, refresh, cancel, onCreated, beginFixture, guided, openView, scrollTop }) {
  const [dashboard,setDashboard]=useState(!!edition && !guided);
  const [page,setPage] = useState(edition ? 'Categories' : 'Details');
  const [guide,setGuide]=useState(guided);
  const progress=categoryProgress(data);
  const ready=progress.length>0 && progress.every(item=>!item.missing.length);
  const [form,setForm] = useState(edition || {});
  const [entryStep,setEntryStep] = useState('entries');
  const [draft,setDraft] = useState({});
  const [regulations,setRegulations] = useState([]);
  const [busy,setBusy] = useState(false);
  const [requested,setRequested] = useState(false);
  const structure = !edition || permissions.includes('manage_championships');
  const entriesAllowed = permissions.includes('manage_championship_entries');
  const template = draft.template || 'Single final';
  const category = (data.categories || []).find(c=>c.id===draft.category) || data.categories?.[0];
  const stageOptions = (data.stages || []).filter(s=>s.category_id===category?.id).sort((a,b)=>a.stage_no-b.stage_no).map(s=>({id:s.id,label:s.title}));
  const scheduleOptions = (data.meetings || []).filter(m=>m.category_id===category?.id).map(m=>({id:m.id,label:fixtures.find(f=>f.id===m.event_id)?.title || m.group_name || 'Meeting'}));
  const entryOptions = (data.entries || []).filter(e=>e.category_id===category?.id).map(e=>({id:e.id,label:e.display_name||e.entry_code}));

  function update(key,value) {
    if (key==='category') {
      setDraft({category:value});
      if (entryStep==='qualification' && (data.stages||[]).filter(s=>s.category_id===value).length<2) setEntryStep('entries');
    } else setDraft(d=>({...d,[key]:value}));
  }
  function field(key,label,details=false,options={}) {
    const state=details?form:draft;
    return <View key={key}><Text style={styles.label}>{label}</Text><TextInput style={styles.input} accessibilityLabel={label} placeholder={label} placeholderTextColor={brand.muted}
      editable={!busy} value={String(state[key] ?? '')} onChangeText={value=>details?setForm(f=>({...f,[key]:value})):update(key,value)} {...options}/></View>;
  }
  function button(label,onPress,primary=false) {
    return <TouchableOpacity accessibilityRole="button" style={primary?styles.primaryBtn:styles.backBtn} onPress={onPress} disabled={busy}>
      <Text style={primary?styles.primaryBtnText:styles.backBtnText}>{label}</Text>
    </TouchableOpacity>;
  }
  function chooser(label, key, options, fallback='', multiple=false) {
    return <SearchPicker label={label} options={options} selected={draft[key] ?? fallback}
      multiple={multiple} onSelect={value=>{
        if (!multiple) return update(key,value);
        const selected=draft[key]||[];
        update(key,toggleChoice(selected,value));
      }}/>;
  }
  function requireValue(value,message='Complete the required fields.') {
    if (!value) throw new Error(message);
    return value;
  }
  async function run(work) {
    if (busy) return;
    setBusy(true);
    try { await work(); refresh(); }
    catch (error) { Alert.alert('Could not save the championship',error.message); }
    finally { setBusy(false); }
  }
  async function write(query, selected='id') {
    const {data:row,error} = await query.select(selected).maybeSingle();
    if (error || !row) throw new Error(error?.message || 'Nothing was saved. Check your permissions or reload the current version.');
    return row;
  }
  function create(name,values) { return write(supabase.from(name).insert({edition_id:edition.id,...values})); }
  const selectCategory = category && chooser('Category','category',(data.categories || []).map(c=>({id:c.id,label:c.title})),category.id);
  const editableConfiguration = structure && edition?.status==='draft';
  const canEditEntries = entriesAllowed && ['draft','published'].includes(edition?.status);
  useEffect(()=>{
    if (!edition?.id || !structure || page!=='Preview') return;
    let current=true;
    supabase.from('regulation_documents').select('id,title,issuer,version,source_url').in('status',['current','superseded'])
      .order('title').then(({data})=>{if (current) setRegulations(data || []);});
    return ()=>{current=false;};
  },[edition?.id,structure,page]);
  const allowedPages=edition ? pages.filter(name=>structure || name==='Entries & draws' || name==='Categories') : ['Details'];
  const step = allowedPages.includes(page) ? page : allowedPages[0];
  const stepIndex = allowedPages.indexOf(step);
  const hasProgression = stageOptions.length>1;
  function move(next,part='entries',id=category?.id) {
    setDashboard(false);
    scrollTop();
    setPage(next);
    setDraft({category:id});
    setEntryStep(part);
    setRequested(false);
  }

  function showDashboard() {
    setGuide(false);setDashboard(true);setDraft({category:category?.id});setForm(edition);scrollTop();
  }
  function openCategory(item,part) {
    move('Entries & draws',part,item.id);
  }
  const multi=progress.find(item=>item.rounds.length>1);
  const tasks=[
    ['Event details','Dates, organiser and entry form',structure,()=>move('Details')],
    ['Categories',progress.length+' competitions · review entries and formats',true,()=>move('Categories')],
    ['Competition format','Choose a template or add rounds',structure,()=>move('Stages')],
    ['Race schedule',(data.meetings||[]).length+' meetings linked',structure,()=>move('Schedule')],
    ['Rider or team entries',(data.entries||[]).length+' entries · reserves and withdrawals',entriesAllowed,()=>move('Entries & draws')],
    ['Qualification rules','Choose which results count towards each round',structure && multi,()=>openCategory(multi.category,'qualification')],
    ['Draws and race orders',(data.draws||[]).length+' riding numbers assigned',entriesAllowed,()=>move('Entries & draws','draws')],
    ['Results and sharing','Review official results and export scores',edition?.status!=='draft',()=>openView('Results',category?.id)],
    ['Progression','Review qualifying riders and teams',edition?.status!=='draft',()=>openView('Progression',category?.id)],
    ['Review and publish',ready?'Format and schedule complete':'Check outstanding tasks',structure,()=>move('Preview')],
    ['Resources and copies','Link documents or copy to a new season',structure,()=>move('Preview','resources')],
  ];
  if (dashboard) return <View>
    {button('← Championship details',cancel)}
    <Text accessibilityRole="header" style={styles.sectionTitle}>{edition.name}</Text>
    <Text style={styles.cardTag}>{edition.status}</Text>
    {editableConfiguration && button('Resume guided setup',()=>{setGuide(true);move('Categories');})}
    {progress.map(({category:c,rounds,missing})=><View key={c.id} style={styles.card}>
      <Text style={styles.cardTitle}>{c.title}</Text>
      <Text style={styles.postBody}>{rounds.map(r=>r.title).join(' → ') || 'No rounds yet'}</Text>
      <Text style={styles.cardSub}>{missing[0] || 'Format and schedule complete'}</Text>
    </View>)}
    {tasks.filter(task=>task[2]).map(([name,hint,,open])=><TouchableOpacity key={name} style={styles.card} accessibilityRole="button" onPress={open}>
      <Text style={styles.cardTitle}>{name} →</Text><Text style={styles.cardSub}>{hint}</Text>
    </TouchableOpacity>)}
  </View>;
  return <View>
    <View style={styles.card}>
      {button(edition?'← Manage championship':'← Match Centre',edition?showDashboard:cancel)}
      <Text style={styles.cardTag}>{edition ? edition.name : 'Create a championship'}</Text>
      {guide && <Text style={styles.cardSub}>Step {stepIndex+1} of {allowedPages.length}</Text>}
      <Text style={styles.cardTitle} accessibilityRole="header">{entryStep==='resources'?'Resources and copies':pageTitle[step]}</Text>
      <Text style={styles.cardSub}>{({
        Details:'Enter the name, season, organiser and both dates. Save before continuing.',
        Categories:'Add one category for each separate competition, such as Open or Women. Use entry codes for protected riders.',
        Stages:'A single final needs just one round. Choose a template, then add the meetings in Race schedule.',
        Schedule:'Link at least one fixture to every round. You can schedule several qualifiers in one round.',
        'Entries & draws':'Save each entry first. Assign riding numbers after the draw. Later rounds need a qualification rule.',
        Preview:'Review each category. Publishing locks the categories and competition format.',
      })[step]}</Text>
      {edition && !editableConfiguration && structure && <Text style={styles.cardSub}>
        The published format and categories are locked. Copy the event to change its format.
      </Text>}
    </View>
    {step==='Details' && <View style={styles.card}>
      {field('name','Championship name (required)',true)}{field('season','Season (required), e.g. 2027 or 2027/28',true)}
      {field('organiser','Organising authority (required)',true)}{!edition && field('country_code','Country code, e.g. AU (optional)',true)}
      {!edition && field('region','State or region (optional)',true)}
      {!edition && <SearchPicker label="Host club (optional)" options={[{id:'',label:'None'},...clubs.map(c=>({id:c.id,label:c.name}))]}
        selected={form.host_club_id || ''} onSelect={host_club_id=>setForm(f=>({...f,host_club_id}))}/>}
      {!edition && <SearchPicker label="Existing competition (optional)" options={[{id:'',label:'None'},...leagues.map(l=>({id:l.id,label:l.name}))]}
        selected={form.league_id || ''} onSelect={league_id=>setForm(f=>({...f,league_id}))}/>}
      <CalendarField label="First competition date" styles={styles} allowClear={false} value={form.starts_on}
        onChange={starts_on=>setForm(current=>({...current,starts_on,ends_on:current.ends_on||starts_on}))}/>
      <CalendarField label="Last competition date" styles={styles} allowClear={false} value={form.ends_on}
        onChange={ends_on=>setForm(current=>({...current,ends_on}))}/>
      <CalendarTimeField label="Entry deadline (optional)" styles={styles} value={form.entry_deadline}
        onChange={entry_deadline=>setForm(current=>({...current,entry_deadline}))}/>
      {field('entry_url','Official entry form URL (optional)',true,{autoCapitalize:'none',keyboardType:'url'})}
      {field('description','Description (optional)',true,{multiline:true})}
      {button(edition?'Save details':'Save draft and continue',()=>run(async ()=>{
        if (form.country_code && !/^[a-z]{2}$/i.test(form.country_code)) throw new Error('Use two letters for the country, such as AU.');
        if (form.region && !form.country_code) throw new Error('Add the country code for this region.');
        const link=form.entry_url?.trim() ? requireValue(sourceUrl(form.entry_url),'Use the official HTTPS entry link.') : null;
        const deadline=form.entry_deadline || null;
        if (deadline && (!/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(deadline) || !Number.isFinite(Date.parse(deadline)))) {
          throw new Error('Include the UTC offset or Z for the entry deadline.');
        }
        if (!form.starts_on || !form.ends_on || form.ends_on<form.starts_on) throw new Error('Choose a start date and an end date on or after it.');
        const values={ name:requireValue(form.name?.trim(),'Enter a championship name.'), season:requireValue(form.season?.trim(),'Enter the season.'), organiser:requireValue(form.organiser?.trim(),'Enter the organising authority.'),
          starts_on:requireValue(optionalDate(form.starts_on)),ends_on:requireValue(optionalDate(form.ends_on)),description:form.description || null,
          entry_deadline:deadline,entry_url:link };
        if (edition) await write(supabase.from('championship_editions').update(values).eq('id',edition.id).eq('revision',edition.revision));
        else {
          const newEdition=await write(supabase.from('championship_editions').insert({...values,country_code:form.country_code?.toUpperCase() || null,
            region:form.region || null,league_id:form.league_id || null,host_club_id:form.host_club_id || null}));
          onCreated(newEdition.id,'setup');
        }
      }),true)}
    </View>}
    {step==='Categories' && <View style={styles.card}>
      <Text style={styles.cardTitle}>Competition categories</Text>
      {progress.map(({category:c,rounds,entries,missing})=><View key={c.id} style={styles.adminMemberBox}>
        <Text style={styles.cardTitle}>{c.title} · {c.format}</Text>
        <Text style={styles.cardSub}>{entries} entries · {edition.status} · {c.protected_entries?'Protected codes':'Reviewed names'}</Text>
        <Text style={styles.postBody}>{rounds.map(r=>r.title).join(' → ')}</Text>
        <Text style={styles.cardSub}>{missing.join(' · ') || 'Format and schedule complete'}</Text>
        {editableConfiguration && button('Edit category',()=>setDraft({category:c.id,editing:c.id,title:c.title,format:c.format}))}
        {structure && button('Competition format',()=>move('Stages','entries',c.id))}
        {entriesAllowed && button('Rider or team entries',()=>openCategory(c,'entries'))}
        {entriesAllowed && button('Draws and race orders',()=>openCategory(c,'draws'))}
        {edition.status!=='draft' && button('Results',()=>openView('Results',c.id))}
      </View>)}
      {editableConfiguration && <>
        <Text style={styles.cardTitle}>{draft.editing?'Edit '+category.title:'Add a category'}</Text>
        {field('title','Category name (required)')}
        {draft.editing && entryOptions.length>0 ? <Text style={styles.cardSub}>Entries already exist. Only the name can change.</Text> :
          chooser('Format','format',asOptions({individual:'Individual',pairs:'Pairs',team:'Team'}),'individual')}
        {!draft.editing && chooser('Public rider names','publicNames',asOptions({protected:'Use entry codes',reviewed:'Use reviewed sporting names'}),'protected')}
        {button(draft.editing?'Save category':'Add category',()=>run(async ()=>{
          const title=requireValue(draft.title?.trim(),'Enter a category name.');
          const format=draft.format||'individual';
          if (draft.editing) {
            await write(supabase.from('championship_categories').update(entryOptions.length?{title}:{title,format})
              .eq('id',draft.editing).eq('title',category.title).eq('format',category.format));
            setDraft({category:draft.editing});
          } else {
            const added=await create('championship_categories',{title,format,protected_entries:draft.publicNames!=='reviewed'});
            setDraft({category:added.id});
          }
        }),true)}
        {draft.editing && button('Cancel edit',()=>setDraft({category:category.id}))}
      </>}
    </View>}
    {step==='Stages' && <View style={styles.card}>
      {selectCategory}
      {(data.stages || []).filter(s=>s.category_id===category?.id).sort((a,b)=>a.stage_no-b.stage_no).map(s=><Text key={s.id} style={styles.cardSub}>
        {s.stage_no}. {s.title} · {scoringModes[s.scoring_mode]}
      </Text>)}
      {editableConfiguration && category && <>
        {!stageOptions.length && <>
          {chooser('Template','template',Object.keys(templates).map(id=>({id,label:id})),template)}
          {templates[template].length>0 && button('Use this template',()=>run(async ()=>{
            const {error}=await supabase.from('championship_stages').insert(templates[template].map(([title,kind],i)=>({
              edition_id:edition.id,category_id:category.id,title,kind,stage_no:i+1,
            })));
            if (error) throw error;
          }))}
        </>}
        <Text style={styles.cardTitle}>Add a custom round</Text>
        {field('title','Round name')}{field('order','Round order',false,{keyboardType:'number-pad'})}
        {chooser('Round type','kind',asOptions(kinds),'custom')}
        {chooser('Scoring','scoring',asOptions(scoringModes),'manual')}
        {button('Add round',()=>run(async ()=>{
          await create('championship_stages',{category_id:category.id,title:requireValue(draft.title?.trim()),kind:draft.kind||'custom',
            stage_no:requireValue(Number(draft.order),'Enter the round order.'),scoring_mode:draft.scoring || 'manual'});
          setDraft({category:category.id});
        }))}
      </>}
    </View>}
    {step==='Schedule' && <View style={styles.card}>
      {selectCategory}
      {scheduleOptions.map(item=><Text key={item.id} style={styles.cardSub}>{item.label}</Text>)}
      {structure && ['draft','published'].includes(edition?.status) && category && <>
        {button('Create a timezone-aware fixture in Match Centre',beginFixture)}
        {chooser('Round','stage',stageOptions)}
        {chooser('Existing fixture','fixture',fixtures.filter(f=>f.event_timezone && !f.timezone_review_reason)
          .map(f=>({id:f.id,label:f.title+' · '+dateLabel(f.event_date)})))}
        {field('group','Group name (optional)')}
        {button('Link fixture to round',()=>run(async ()=>{
          await create('championship_meetings',{category_id:category.id,stage_id:requireValue(draft.stage,'Choose a competition round.'),
            event_id:requireValue(draft.fixture,'Choose a fixture to link.'),group_name:draft.group || null});
          setDraft({category:category.id});
        }))}
        {chooser('Change meeting status','statusMeeting',scheduleOptions)}
        {chooser('Schedule status','meetingStatus',asOptions({scheduled:'Scheduled',postponed:'Postponed',cancelled:'Cancelled'}),'scheduled')}
        {button('Save meeting status',()=>run(async ()=>{
          await write(supabase.from('championship_meetings').update({status:draft.meetingStatus || 'scheduled'}).eq('id',requireValue(draft.statusMeeting)));
          await supabase.functions.invoke('send-push-acceptance',{body:{kind:'championship',edition_id:edition.id,notice_kind:'schedule'}});
        }))}
      </>}
    </View>}
    {step==='Entries & draws' && <View style={styles.rolePickRow}>
      {entriesAllowed && button('Rider or team entries',()=>move(step),entryStep==='entries')}
      {entriesAllowed && button('Draws',()=>move(step,'draws'),entryStep==='draws')}
      {hasProgression && structure && button('Qualification rules',()=>move(step,'qualification'),entryStep==='qualification')}
    </View>}
    {step==='Entries & draws' && entryStep==='entries' && <View style={styles.card}>
      {selectCategory}
      {!category && <Text style={styles.cardSub}>Add a category first.</Text>}
      {(data.entries || []).filter(e=>e.category_id===category?.id).map(e=><Text key={e.id} style={styles.cardSub}>
        {e.entry_code}{e.display_name?' · '+e.display_name:''} · {entryStates[e.status]}
      </Text>)}
      {canEditEntries && category && <>
        <Text style={styles.cardTitle}>Entries</Text>
        {field('code','Unique entry code')}
        {!category.protected_entries && field('name','Public sporting name (optional)')}
        {category.format!=='individual' && <>
          {field('teamName',category.format==='pairs'?'Pair name (optional)':'Team name (optional)')}
          {chooser('Representation','teamKind',asOptions({club:'Club team',regional:'Regional team',national:'National team',
            combined:'Combined clubs',temporary:'Competition-only entry'}),'temporary')}
        </>}
        {chooser('Parent club (optional)','club',clubs.map(c=>({id:c.id,label:c.name})))}
        {chooser('Entry status','entryStatus',asOptions(entryStates),'entered')}
        {button('Add entry',()=>run(async ()=>{
          const code=requireValue(draft.code?.trim(),'Enter a unique entry code.');
          if (!/^[A-Za-z0-9-]{1,24}$/.test(code)) throw new Error('Use up to 24 letters, numbers or hyphens for the code.');
          let teamId=null;
          if (category.format!=='individual' && draft.teamName?.trim()) {
            const kind=draft.teamKind || 'temporary';
            if (kind==='club' && !draft.club) throw new Error('Choose the parent club for this entry.');
            const options={name:draft.teamName.trim(),kind,parent_club_id:kind==='club'?draft.club:null,
              country_code:['regional','national'].includes(kind)?edition.country_code:null,
              region:kind==='regional'?edition.region:null,edition_id:edition.id};
            let query=supabase.from('competition_teams').select('id').eq('edition_id',edition.id).eq('name',options.name).eq('kind',kind);
            query=options.parent_club_id?query.eq('parent_club_id',options.parent_club_id):query.is('parent_club_id',null);
            query=options.country_code?query.eq('country_code',options.country_code):query.is('country_code',null);
            query=options.region?query.eq('region',options.region):query.is('region',null);
            const {data:known,error}=await query.maybeSingle();
            if (error) throw error;
            teamId=(known || await write(supabase.from('competition_teams').insert(options))).id;
          }
          await create('championship_entries',{category_id:category.id,entry_code:code,
            display_name:category.protected_entries?null:draft.name?.trim()||null,club_id:draft.club||null,
            status:draft.entryStatus||'entered',team_id:teamId});
          setDraft({category:category.id});
        }))}
        {chooser('Existing entry','editEntry',entryOptions)}
        {button('Update existing entry status',()=>run(async ()=>{
          await write(supabase.from('championship_entries').update({status:draft.entryStatus||'entered'}).eq('id',requireValue(draft.editEntry)));
        }))}
        {field('riderName','Private roster rider label (optional)')}
        {button('Add rider to selected private roster',()=>run(async ()=>{
          await create('championship_entry_members',{category_id:category.id,entry_id:requireValue(draft.editEntry),
            rider_label:requireValue(draft.riderName?.trim()),club_id:draft.club||null});
        }))}
      </>}
    </View>}
    {step==='Entries & draws' && entryStep==='draws' && <View style={styles.card}>
      {selectCategory}
      {!canEditEntries || !scheduleOptions.length || !entryOptions.length ? <Text style={styles.cardSub}>Draws require an open competition, a linked meeting and saved entries.</Text> : <>
        <Text style={styles.cardTitle}>Confirmed draw</Text>
        {chooser('Draw meeting','drawMeeting',scheduleOptions)}
        {chooser('Draw entry','drawEntry',entryOptions)}
        {field('number','Riding number',false,{keyboardType:'number-pad'})}
        {(data.draws || []).filter(d=>d.meeting_id===draft.drawMeeting).map(d=><Text key={d.entry_id} style={styles.cardSub}>
          {d.riding_number}. {entryOptions.find(item=>item.id===d.entry_id)?.label}
        </Text>)}
        {button('Save riding number',()=>run(async ()=>{
          const meeting_id=requireValue(draft.drawMeeting,'Choose the meeting for this draw.');
          const entry_id=requireValue(draft.drawEntry,'Select the rider or team.');
          const riding_number=requireValue(Number(draft.number),'Enter a riding number.');
          const {error}=await supabase.from('championship_draws').upsert({edition_id:edition.id,category_id:category.id,meeting_id,entry_id,riding_number},{onConflict:'meeting_id,entry_id'});
          if (error) throw error;
        }))}
      </>}
    </View>}
    {step==='Entries & draws' && entryStep==='qualification' && hasProgression && structure && <View style={styles.card}>
      {selectCategory}
      {(data.routes || []).filter(r=>r.category_id===category?.id).map(r=><Text key={r.id} style={styles.cardSub}>
        {r.title} · {routeMethods[r.method]} · {r.places}
      </Text>)}
      {editableConfiguration && category && <>
        {chooser('Existing route','sourceRoute',(data.routes || []).filter(r=>r.category_id===category.id)
          .map(r=>({id:r.id,label:r.title})))}
        {draft.sourceRoute && <>
          {(data.route_sources || []).filter(link=>link.route_id===draft.sourceRoute).map(link=>
            <View key={link.source_meeting_id}>
              {button('Remove source · '+(scheduleOptions.find(m=>m.id===link.source_meeting_id)?.label || 'Meeting'),()=>run(async ()=>{
                const {error}=await supabase.from('championship_route_sources').delete()
                  .eq('route_id',link.route_id).eq('source_meeting_id',link.source_meeting_id);
                if (error) throw error;
              }))}
            </View>)}
          {chooser('Link source meetings','sourceMeetings',scheduleOptions,[],true)}
          {button('Save source meetings',()=>run(async ()=>{
            const existing=(data.route_sources || []).filter(link=>link.route_id===draft.sourceRoute).map(link=>link.source_meeting_id);
            const {error}=await supabase.rpc('set_championship_route_sources',{p_route:draft.sourceRoute,
              p_meetings:[...new Set([...existing,...(draft.sourceMeetings || [])])]});
            if (error) throw error;
          }))}
        </>}
        {field('title','Route name')}{chooser('Destination round','target',stageOptions)}
        {chooser('Qualification method','method',asOptions(routeMethods),'manual')}
        {chooser('Source meetings','sources',scheduleOptions,[],true)}
        {field('places','Qualifying places',false,{keyboardType:'number-pad'})}
        {field('ruleSource','Verified rules URL for calculated routes',false,{autoCapitalize:'none',keyboardType:'url'})}
        {button('Add qualification route',()=>run(async ()=>{
          const title=requireValue(draft.title?.trim()), method=draft.method||'manual';
          const places=requireValue(Number(draft.places),'Enter the qualifying places.');
          const rule_source=sourceUrl(draft.ruleSource);
          if (!['manual','direct','seeded'].includes(method) && (!rule_source || !draft.sources?.length)) {
            throw new Error('Select the source meetings and verify this method against official rules.');
          }
          const {data:route,error}=await supabase.rpc('add_championship_route',{p_edition:edition.id,p_category:category.id,
            p_target:requireValue(draft.target),p_title:title,p_method:method,p_places:places,p_source:rule_source,p_meetings:draft.sources||[]});
          if (error || !route) throw error || new Error('No route was saved.');
          setDraft({category:category.id});
        }))}
      </>}
    </View>}
    {step==='Preview' && <View style={styles.card}>
      <Text style={styles.cardTitle}>Review the championship</Text>
      <Text style={styles.cardSub}>{(data.categories || []).length} categories · {(data.stages || []).length} rounds · {(data.meetings || []).length} linked meetings</Text>
      <Text style={styles.cardSub}>{(data.entries || []).length} entries · {(data.draws || []).length} confirmed riding numbers</Text>
      <Text style={styles.cardSub}>{(data.routes || []).length} qualification routes</Text>
      <Text style={styles.cardSub}>{dateLabel(edition.starts_on)} to {dateLabel(edition.ends_on)}</Text>
      {(data.categories || []).map(item=><View key={item.id} style={styles.adminMemberBox}>
        <Text style={styles.cardTitle}>{item.title}</Text>
        <Text style={styles.cardSub}>{(data.stages || []).filter(stage=>stage.category_id===item.id)
          .sort((a,b)=>a.stage_no-b.stage_no).map(stage=>stage.title).join(' → ') || 'Add a competition format before publishing.'}</Text>
        <Text style={styles.cardSub}>{(data.meetings || []).filter(meeting=>meeting.category_id===item.id).length} scheduled meeting(s)</Text>
      </View>)}
      {entryStep==='resources' && <>
      {!!regulations.length && <>
        {chooser('Regulation version','regulation',regulations.map(r=>({id:r.id,label:r.title+' · '+r.version})))}
        {button('Link regulation version',()=>run(async ()=>{
          const r=regulations.find(item=>item.id===draft.regulation);
          if (!r) throw new Error('Choose a published regulation version.');
          await create('championship_resources',{title:r.title,publisher:r.issuer,url:r.source_url,
            content_type:'regulations',regulation_id:r.id});
        }))}
      </>}
      {field('resourceTitle','Resource title')}{field('publisher','Source or publisher')}{field('url','Official resource URL',false,{autoCapitalize:'none',keyboardType:'url'})}
      {chooser('Resource type','resourceType',asOptions({report:'Report',video:'Video',draw:'Draw',regulations:'Regulations',entry_form:'Entry form',
        organiser:'Organiser site',results:'Results',preview:'Preview'}),'report')}
      {button('Add external resource',()=>run(async ()=>{
        await create('championship_resources',{title:requireValue(draft.resourceTitle?.trim()),publisher:requireValue(draft.publisher?.trim()),
          url:requireValue(sourceUrl(draft.url),'Use a valid public HTTPS URL.'),content_type:draft.resourceType||'report'});
      }))}
      {structure && <>
        <Text style={styles.cardTitle}>Copy this structure to another season</Text>
        {field('copyName','New championship name')}{field('copySeason','New season')}
        <CalendarField label="Copy start date" styles={styles} value={draft.copyStart} onChange={value=>update('copyStart',value)}/>
        <CalendarField label="Copy end date" styles={styles} value={draft.copyEnd} onChange={value=>update('copyEnd',value)}/>
        {button('Create a copy as draft',()=>run(async ()=>{
          const {data:copy,error}=await supabase.rpc('duplicate_championship_structure',{p_source:edition.id,
            p_name:requireValue(draft.copyName?.trim()),p_season:requireValue(draft.copySeason?.trim()),
            p_start:requireValue(optionalDate(draft.copyStart)),p_end:requireValue(optionalDate(draft.copyEnd))});
          if (error || !copy) throw error || new Error('No draft was created.');
          onCreated(copy,true);
        }))}
      </>}
      </>}
      {entryStep!=='resources' && !ready && <Text style={styles.cardSub}>{progress.length?progress.flatMap(item=>item.missing.map(note=>item.category.title+' · '+note)).join('\n'):'Add at least one category.'}</Text>}
      {entryStep!=='resources' && ready && edition.status==='draft' && button(requested?'Confirm publication':'Preview publication',()=>{
        if (!requested) { setRequested(true); return; }
        run(async ()=>{
          const {error}=await supabase.rpc('set_championship_status',{p_edition:edition.id,p_status:'published',p_revision:edition.revision});
          if (error) throw error;
          cancel();
        });
      },true)}
      {entryStep!=='resources' && edition.status==='published' && button('Confirm championship complete',()=>run(async ()=>{
        const {error}=await supabase.rpc('set_championship_status',{p_edition:edition.id,p_status:'completed',p_revision:edition.revision});
        if (error) throw error;
        await supabase.functions.invoke('send-push-acceptance',{body:{kind:'championship',edition_id:edition.id,notice_kind:'winners'}});
        cancel();
      }))}
    </View>}
    {guide && allowedPages.length>1 && <View style={styles.rolePickRow}>
      {stepIndex>0 && button('Back',()=>move(allowedPages[stepIndex-1]))}
      {stepIndex+1<allowedPages.length && button('Next · '+pageTitle[allowedPages[stepIndex+1]],()=>move(allowedPages[stepIndex+1]),true)}
    </View>}
  </View>;
}
