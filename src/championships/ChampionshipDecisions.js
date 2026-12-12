import React, { useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../supabase';
import { publicationRequest, resultRows, toggleChoice } from './model.mjs';

const outcomes = ['finished','withdrawn','absent','disqualified'];
const candidateStatus = {manual:'Organiser decision',eligible:'Provisionally eligible',boundary_tie:'Tie at the qualification boundary',
  pending:'Awaiting all official results',below_boundary:'Below the qualifying places'};

export default function ChampionshipDecisions({ edition, data, matches, versions, entries, styles, brand,
  SearchPicker, refresh, view, notify }) {
  const [key,setKey]=useState('');
  const [review,setReview]=useState(null);
  const [scores,setScores]=useState({});
  const [selection,setSelection]=useState([]);
  const [request,setRequest]=useState(publicationRequest);
  const [reason,setReason]=useState('');
  const [reconciled,setReconciled]=useState(false);
  const [busy,setBusy]=useState(false);
  const meeting=matches.find(m=>m.id===key);
  const official=versions.get(key);
  const drawn=(data.draws || []).filter(d=>d.meeting_id===key).sort((a,b)=>a.riding_number-b.riding_number);
  const routes=(data.routes || []).filter(r=>matches.some(m=>m.category_id===r.category_id));
  const results=view==='Results';
  if (edition.status!=='published') return null;

  async function work(job) {
    if (busy) return;
    setBusy(true);
    try { await job(); }
    catch (error) { Alert.alert('Could not save the decision',error.message); }
    finally { setBusy(false); }
  }
  async function preview(id) {
    setKey(id);
    setReview(null);
    setReason('');
    setReconciled(false);
    setSelection([]);
    setRequest(publicationRequest());
    if (!id) return;
    if (results) {
      const saved=versions.get(id);
      const rows=(data.result_rows || []).filter(row=>row.result_id===saved?.id);
      setScores(Object.fromEntries(rows.map(row=>[row.entry_id,{position:row.finishing_position,points:row.points,outcome:row.outcome}])));
      if (!saved) return;
      return work(async ()=>{
        const {data:stages,error}=await supabase.rpc('championship_affected_stages',{p_meeting:id});
        if (error) throw error;
        setReview(stages || []);
      });
    }
    return work(async ()=>{
      const {data:eligibility,error}=await supabase.rpc('preview_championship_route',{p_route:id});
      if (error) throw error;
      setReview(eligibility);
      setSelection(eligibility.candidates.filter(c=>c.decision==='eligible').map(c=>c.entry_id));
    });
  }
  const change=(id,name,value)=>setScores(previous=>({...previous,[id]:{...previous[id],[name]:value}}));
  const button=(label,onPress)=> <TouchableOpacity accessibilityRole="button" style={styles.primaryBtn} disabled={busy} onPress={onPress}>
    <Text style={styles.primaryBtnText}>{label}</Text></TouchableOpacity>;

  return <View style={styles.card}>
    <Text style={styles.cardTitle}>{results?'Official result administration':'Qualification decisions'}</Text>
    <SearchPicker label={results?'Meeting':'Route'} selected={key} onSelect={preview}
      options={results?matches.map(m=>({id:m.id,label:m.fixture?.title || m.group_name || 'Meeting'})):routes.map(r=>({id:r.id,label:r.title}))}/>
    {results && meeting && <>
      {meeting.fixture?.result_summary && <Text style={styles.cardSub}>Fixture score summary · {meeting.fixture.result_summary}</Text>}
      {!drawn.length && <Text style={styles.cardSub}>Confirm the draw before entering official results.</Text>}
      {drawn.map(d=><View key={d.entry_id} style={styles.adminMemberBox}>
        <Text style={styles.cardTitle}>{d.riding_number}. {entries.get(d.entry_id)}</Text>
        <SearchPicker label="Outcome" options={outcomes.map(id=>({id,label:id}))}
          selected={scores[d.entry_id]?.outcome||'finished'} onSelect={value=>change(d.entry_id,'outcome',value)}/>
        {(scores[d.entry_id]?.outcome || 'finished')==='finished' && <TextInput style={styles.input}
          accessibilityLabel={'Official place for '+entries.get(d.entry_id)} placeholder="Official place" placeholderTextColor={brand.muted}
          keyboardType="number-pad" value={String(scores[d.entry_id]?.position??'')} onChangeText={value=>change(d.entry_id,'position',value)}/>}
        <TextInput style={styles.input} accessibilityLabel={'Points for '+entries.get(d.entry_id)}
          placeholder="Points (optional)" placeholderTextColor={brand.muted} keyboardType="decimal-pad"
          value={String(scores[d.entry_id]?.points??'')} onChangeText={value=>change(d.entry_id,'points',value)}/>
      </View>)}
      {official && review?.length>0 && <View style={styles.adminMemberBox}>
        <Text style={styles.cardTitle}>Affected later stages</Text>
        {review.map(s=><Text key={s.stage_id} style={styles.cardSub}>{s.title}{s.has_result?' · official result retained':s.has_draw?' · draw retained':''}</Text>)}
        <TouchableOpacity accessibilityRole="checkbox" accessibilityState={{checked:reconciled}} onPress={()=>setReconciled(!reconciled)}>
          <Text style={styles.backBtnText}>{reconciled?'✓ ':''}I have reviewed the existing decisions and recorded their resolution.</Text>
        </TouchableOpacity>
      </View>}
      {drawn.length>0 && <>
        {official && <TextInput style={styles.input} placeholder="Correction reason" accessibilityLabel="Correction reason"
          placeholderTextColor={brand.muted} value={reason} onChangeText={setReason}/>}
        {button(official?'Publish amended official result':'Publish official result',()=>work(async ()=>{
          const rows=resultRows(drawn,scores);
          const {error}=await supabase.rpc('publish_championship_result',{p_meeting:meeting.id,p_expected:official?.revision||0,
            p_request:request,p_rows:rows,p_reason:reason||null,p_reconciled:reconciled});
          if (error) throw error;
          setKey('');setRequest(publicationRequest());refresh();
          void notify(edition.id,'result');
        }))}
      </>}
    </>}
    {!results && review && <>
      <Text style={styles.cardSub}>{review.pending?review.pending+' source results pending':review.places+' qualifying places'}</Text>
      {review.candidates.map(c=><Text key={c.entry_id} style={styles.cardSub}>
        {c.display_name || c.entry_code} · {candidateStatus[c.decision]}{c.value!=null?' · '+c.value:''}
      </Text>)}
      {!review.pending && <>
        <SearchPicker label="Confirmed qualifiers" options={review.candidates.filter(c=>c.decision!=='below_boundary')
          .map(c=>({id:c.entry_id,label:(c.display_name||c.entry_code)+' · '+candidateStatus[c.decision]}))}
          selected={selection} multiple onSelect={id=>setSelection(current=>toggleChoice(current,id))}/>
        <TextInput style={styles.input} placeholder="Official decision or tie resolution" accessibilityLabel="Official decision or tie resolution"
          placeholderTextColor={brand.muted} value={reason} onChangeText={setReason}/>
        {button('Confirm qualifiers',()=>work(async ()=>{
          if (selection.length!==Number(review.places)) throw new Error('Select exactly '+review.places+' qualifiers.');
          if (!reason.trim()) throw new Error('Record the official decision or tie resolution.');
          const {error}=await supabase.rpc('confirm_championship_route',{p_route:key,p_entries:selection,p_sources:review.sources,p_reason:reason});
          if (error) throw error;
          setReview(null);setKey('');refresh();
          void notify(edition.id,'qualification');
        }))}
      </>}
    </>}
  </View>;
}
