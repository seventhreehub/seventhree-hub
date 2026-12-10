import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { supabase } from '../../supabase';
import { optionalDate, sourceUrl } from './links.mjs';

const categories = {rules:'Rules', supplementary_rules:'Supplementary rules', guidance:'Guidance',
  amendment:'Amendment', entry_form:'Entry form', supporting_document:'Supporting document'};
const statuses = {draft:'Draft', current:'Current', superseded:'Superseded', archived:'Archived'};
const blank = { title:'', description:'', issuer:'', country_code:'', region:'', version:'', source_url:'',
  category:'rules', published_on:'', effective_on:'', verified_on:'', status:'draft', supersedes_id:null };
const fields = [['title','Document title'],['issuer','Issuing authority'],['version','Version or revision'],
  ['country_code','Country code (optional, e.g. AU)'],['region','Region (optional)'],['source_url','Official HTTPS link'],
  ['description','Short description (optional)'],['published_on','Publication date (YYYY-MM-DD)'],
  ['effective_on','Effective date (YYYY-MM-DD)'],['verified_on','Checked on (YYYY-MM-DD)']];

async function openDocument(item) {
  const url = sourceUrl(item.source_url);
  try { if (!url) throw new Error(); await Linking.openURL(url); }
  catch { Alert.alert('Could not open this source', 'Check your connection or try the official source later.'); }
}

export default function RegulationsLibrary({ canEdit, leagues, styles, brand, SearchPicker }) {
  const [documents,setDocuments] = useState([]);
  const [associations,setAssociations] = useState([]);
  const [search,setSearch] = useState('');
  const [country,setCountry] = useState('');
  const [region,setRegion] = useState('');
  const [league,setLeague] = useState('');
  const [form,setForm] = useState(null);
  const [problem,setProblem] = useState('');
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [revision,setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('regulation_documents').select('*').order('status').order('title'),
      supabase.from('league_regulations').select('league_id,regulation_id'),
    ]).then(([docs,links]) => {
      if (!active) return;
      setProblem(docs.error || links.error ? 'Could not load regulations.' : '');
      setDocuments(docs.data || []);
      setAssociations(links.data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [canEdit,revision]);
  const regionOptions = [...new Set(documents.filter(d => !country || d.country_code === country).map(d=>d.region).filter(Boolean))];
  const countryOptions = [...new Set(documents.map(d=>d.country_code).filter(Boolean))];
  const leagueOptions = leagues.map(item=>({id:item.id,label:item.name}));
  const visible = documents.filter(d => (canEdit || ['current','superseded'].includes(d.status)) && (!country || d.country_code === country) && (!region || d.region === region)
    && (!league || associations.some(link => link.regulation_id === d.id && link.league_id === league))
    && (!search.trim() || [d.title,d.description,d.issuer,d.country_code,d.region,d.version,categories[d.category]].filter(Boolean)
      .join(' ').toLowerCase().includes(search.trim().toLowerCase())));

  async function save() {
    if (saving || !canEdit) return;
    try {
      const url = sourceUrl(form.source_url);
      const countryCode = form.country_code?.trim().toUpperCase();
      if (!url || !form.title.trim() || !form.issuer.trim() || !form.version.trim()) {
        throw new Error('Enter a title, issuer, version and valid official HTTPS link.');
      }
      if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) throw new Error('Enter a two-letter country code.');
      const verified_on = optionalDate(form.verified_on);
      if (form.status !== 'draft' && !verified_on) throw new Error('Open the official source and record the date you checked it.');
      const payload = {
        title:form.title.trim(), description:form.description?.trim() || null, issuer:form.issuer.trim(),
        country_code:countryCode || null, region:form.region?.trim() || null, category:form.category,
        version:form.version.trim(), source_url:url, published_on:optionalDate(form.published_on),
        effective_on:optionalDate(form.effective_on), verified_on, status:form.status,
        supersedes_id:form.supersedes_id || null,
      };
      setSaving(true);
      const query = form.id
        ? supabase.from('regulation_documents').update(payload).eq('id',form.id).eq('updated_at',form.updated_at)
        : supabase.from('regulation_documents').insert(payload);
      const { data,error } = await query.select('id').maybeSingle();
      if (error || !data) throw new Error(error?.message || 'This record changed or you no longer have permission. Reopen it and try again.');
      setForm(null);
      setRevision(value=>value+1);
    } catch (error) {
      Alert.alert('Could not save regulation',error.message);
    } finally {
      setSaving(false);
    }
  }

  async function linkLeague(documentId,leagueId,linked) {
    if (!leagueId || saving) return;
    setSaving(true);
    const query = supabase.from('league_regulations');
    const {data,error} = await (linked
      ? query.delete().eq('league_id',leagueId).eq('regulation_id',documentId)
      : query.insert({league_id:leagueId,regulation_id:documentId})).select('league_id').maybeSingle();
    setSaving(false);
    if (error || !data) { Alert.alert('Could not update the competition link'); return; }
    setRevision(value=>value+1);
  }

  if (canEdit && form) {
    const lockedVersion = form.id && form.originalStatus !== 'draft';
    return <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{form.id ? 'Edit regulation' : 'Add a regulation'}</Text>
      {fields.map(([key,label])=><TextInput key={key} style={styles.input} placeholder={label} accessibilityLabel={label}
        editable={!lockedVersion || !['title','issuer','version','country_code','region','source_url'].includes(key)}
        placeholderTextColor={brand.muted} value={form[key] || ''} autoCapitalize={key==='source_url'?'none':'sentences'}
        keyboardType={key==='source_url'?'url':'default'}
        onChangeText={value=>setForm(item=>({...item,[key]:value}))}/>)}
      <TouchableOpacity accessibilityRole="link" onPress={()=>openDocument(form)} style={styles.backBtn}>
        <Text style={styles.backBtnText}>Open official source to verify</Text>
      </TouchableOpacity>
      <SearchPicker label="Document type" options={Object.entries(categories).map(([id,label])=>({id,label}))}
        selected={form.category} onSelect={category=>setForm(value=>({...value,category}))}/>
      <SearchPicker label="Publication status" options={Object.entries(statuses).map(([id,label])=>({id,label}))}
        selected={form.status} onSelect={status=>setForm(value=>({...value,status}))}/>
      {!lockedVersion && <SearchPicker label="Previous version"
        options={[{id:'',label:'None'},...documents.filter(item=>item.id!==form.id && ['current','superseded'].includes(item.status))
          .map(item=>({id:item.id,label:item.title+' · '+item.version}))]}
        selected={form.supersedes_id || ''} onSelect={supersedes_id=>setForm(value=>({...value,supersedes_id}))}/>}
      <TouchableOpacity accessibilityRole="button" style={styles.primaryBtn} onPress={save} disabled={saving}>
        <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save regulation'}</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setForm(null)} disabled={saving}>
        <Text style={styles.backBtnText}>Cancel</Text>
      </TouchableOpacity>
    </View>;
  }

  return <View>
    <View style={styles.card}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Rules &amp; Regulations</Text>
      <TextInput accessibilityLabel="Search regulations" placeholder="Search titles, issuers or versions" style={styles.input}
        placeholderTextColor={brand.muted} value={search} onChangeText={setSearch}/>
      <SearchPicker label="Country" options={[{id:'',label:'All countries'},...countryOptions.map(id=>({id,label:id}))]}
        selected={country} onSelect={id=>{setCountry(id);setRegion('');}}/>
      {!!regionOptions.length && <SearchPicker label="Region" options={[{id:'',label:'All regions'},...regionOptions.map(id=>({id,label:id}))]}
        selected={region} onSelect={setRegion}/>}
      <SearchPicker label="Competition" options={[{id:'',label:'All competitions'},...leagueOptions]}
        selected={league} onSelect={setLeague}/>
      {canEdit && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setForm(blank)}>
        <Text style={styles.backBtnText}>+ Add regulation</Text>
      </TouchableOpacity>}
    </View>
    {loading && <ActivityIndicator accessibilityLabel="Loading regulations" color={brand.orange}/>}
    {!!problem && <TouchableOpacity accessibilityRole="button" style={styles.card} onPress={()=>setRevision(value=>value+1)}>
      <Text style={styles.backBtnText}>{problem} Tap to retry.</Text>
    </TouchableOpacity>}
    {!loading && !problem && !visible.length && <Text style={styles.cardSub}>No regulations match these filters.</Text>}
    {visible.map(item=><View style={styles.card} key={item.id}>
      <Text style={styles.cardTag}>{statuses[item.status]} · {categories[item.category]}</Text>
      <Text style={styles.cardTitle}>{item.title}</Text>
      <Text style={styles.cardSub}>{[item.issuer,item.country_code,item.region,item.version].filter(Boolean).join(' · ')}</Text>
      {!!item.description && <Text style={styles.postBody}>{item.description}</Text>}
      {!!item.effective_on && <Text style={styles.cardSub}>Effective {item.effective_on}</Text>}
      {!!item.verified_on && <Text style={styles.cardSub}>Source checked {item.verified_on}</Text>}
      <TouchableOpacity accessibilityRole="link" accessibilityLabel={'Open official source for '+item.title} style={styles.backBtn}
        onPress={()=>openDocument(item)}><Text style={styles.backBtnText}>Open official source ↗</Text></TouchableOpacity>
      {canEdit && <View>
        <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setForm({...item,originalStatus:item.status})}>
          <Text style={styles.backBtnText}>Edit regulation</Text>
        </TouchableOpacity>
        <SearchPicker label="Manage competition associations" disabled={saving} options={leagueOptions.map(option=>({
          ...option,label:(associations.some(link=>link.league_id===option.id && link.regulation_id===item.id) ? 'Remove · ' : 'Link · ')+option.label,
        }))} selected="" onSelect={id=>linkLeague(item.id,id,associations.some(link=>link.league_id===id&&link.regulation_id===item.id))}/>
      </View>}
    </View>)}
  </View>;
}
