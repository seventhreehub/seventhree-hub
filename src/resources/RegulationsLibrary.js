import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Text, TextInput, TouchableOpacity, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import * as Crypto from 'expo-crypto';
import { WebView } from 'react-native-webview';
import CalendarField from '../CalendarField';
import { dateLabel } from '../displayDates.mjs';
import { supabase } from '../../supabase';
import { optionalDate, sourceUrl } from './links.mjs';

const categories = {rules:'Rules', supplementary_rules:'Supplementary rules', guidance:'Guidance',
  amendment:'Amendment', entry_form:'Entry form', supporting_document:'Supporting document'};
const statuses = {draft:'Draft', current:'Current', superseded:'Superseded', archived:'Archived'};
const blank = { title:'', description:'', issuer:'', country_code:'', region:'', version:'', source_url:'', pdf_path:null,
  category:'rules', published_on:'', effective_on:'', verified_on:'', status:'draft', supersedes_id:null };
const fields = [['title','Document title'],['issuer','Issuing authority'],['version','Version or revision'],
  ['source_url','Official HTTPS link (optional)'],['description','Short description (optional)']];
const dates = [['published_on','Publication date'],['effective_on','Effective date'],['verified_on','Source verification date']];
const countryNames = {GB:'United Kingdom',AU:'Australia',PL:'Poland',NZ:'New Zealand'};


async function openDocument(item) {
  const url = sourceUrl(item.source_url);
  try { if (!url) throw new Error(); await Linking.openURL(url); }
  catch { Alert.alert('Could not open this source', 'Check your connection or try the official source later.'); }
}

export default function RegulationsLibrary({ canEdit, clubs, leagues, styles, brand, SearchPicker }) {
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
  const [pdf,setPdf] = useState(null);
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
  const visible = documents.filter(d => (canEdit || d.status==='current') && (!country || d.country_code === country) && (!region || d.region === region)
    && (!league || associations.some(link => link.regulation_id === d.id && link.league_id === league))
    && (!search.trim() || [d.title,d.description,d.issuer,d.country_code,d.region,d.version,categories[d.category]].filter(Boolean)
      .join(' ').toLowerCase().includes(search.trim().toLowerCase())));

  async function save() {
    if (saving || !canEdit) return;
    try {
      const url = sourceUrl(form.source_url);
      const countryCode = form.country_code?.trim().toUpperCase();
      if (!form.title.trim()) throw new Error('Enter a document title.');
      if (!form.issuer.trim()) throw new Error('Enter the issuing authority.');
      if (!form.version.trim()) throw new Error('Enter a version or revision.');
      if (form.source_url?.trim() && !url) throw new Error('Enter a valid public HTTPS address in Official HTTPS link.');
      if (form.status !== 'draft' && !url && !form.pdf_path) throw new Error('Add a PDF or an official HTTPS link before publishing.');
      if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) throw new Error('Enter a two-letter country code.');
      const verified_on = optionalDate(form.verified_on);
      if (form.status !== 'draft' && !verified_on) throw new Error('Open the official source and record the date you checked it.');
      const payload = {
        title:form.title.trim(), description:form.description?.trim() || null, issuer:form.issuer.trim(),
        country_code:countryCode || null, region:form.region?.trim() || null, category:form.category,
        version:form.version.trim(), source_url:url, pdf_path:form.pdf_path || null, published_on:optionalDate(form.published_on),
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

  async function uploadPdf() {
    if (saving || !canEdit) return;
    setSaving(true);
    try {
      const result=await DocumentPicker.getDocumentAsync({type:'application/pdf',copyToCacheDirectory:true});
      if (result.canceled) return;
      const file=new File(result.assets[0].uri);
      if (!file.size || file.size>5242880) throw new Error('Choose a PDF no larger than 5 MB.');
      const bytes=await file.bytes();
      if (String.fromCharCode(...bytes.slice(0,5))!=='%PDF-') throw new Error('The selected file is not a PDF.');
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if (authError || !user) throw new Error('Sign in again before uploading a PDF.');
      const path=user.id+'/'+Crypto.randomUUID()+'.pdf';
      const {error}=await supabase.storage.from('regulation-pdfs').upload(path,bytes,{contentType:'application/pdf'});
      if (error) throw error;
      setForm(current=>current ? {...current,pdf_path:path,verified_on:''} : current);
    } catch (err) {
      Alert.alert('Could not upload PDF',err.message);
    } finally {
      setSaving(false);
    }
  }

  async function openPdf(item) {
    const {data,error}=await supabase.storage.from('regulation-pdfs').createSignedUrl(item.pdf_path,120);
    if (error || !data?.signedUrl) return Alert.alert('Could not open PDF','Try again or use the official source if available.');
    if (Platform.OS==='ios') setPdf(data.signedUrl);
    else Linking.openURL(data.signedUrl).catch(()=>Alert.alert('Could not open PDF','Try again or use the official source if available.'));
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
      <SearchPicker label="Country" disabled={lockedVersion} options={[{id:'',label:'International'},...Object.entries(countryNames).map(([id,label])=>({id,label}))]}
        selected={form.country_code || ''} onSelect={country_code=>setForm(value=>({...value,country_code,region:''}))}/>
      {!!form.country_code && <SearchPicker label="Region" disabled={lockedVersion} options={[
        {id:'',label:'National'},...([...new Set(clubs.filter(club=>club.country===countryNames[form.country_code])
          .map(club=>club.region).filter(Boolean))].map(id=>({id,label:id}))),
      ]} selected={form.region || ''} onSelect={region=>setForm(value=>({...value,region}))}/>}
      {dates.map(([field,label])=><CalendarField key={field} label={label} styles={styles} value={form[field]}
        onChange={value=>setForm(current=>({...current,[field]:value}))}/>)}
      {!lockedVersion && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} disabled={saving}
        onPress={uploadPdf}><Text style={styles.backBtnText}>{form.pdf_path?'Replace PDF':'Upload PDF (up to 5 MB)'}</Text></TouchableOpacity>}
      {!!form.source_url && <TouchableOpacity accessibilityRole="link" onPress={()=>openDocument(form)} style={styles.backBtn}>
        <Text style={styles.backBtnText}>Open official source to verify</Text>
      </TouchableOpacity>}
      <SearchPicker label="Document type" options={Object.entries(categories).map(([id,label])=>({id,label}))}
        selected={form.category} onSelect={category=>setForm(value=>({...value,category}))}/>
      <SearchPicker label="Publication status" options={Object.entries(statuses).map(([id,label])=>({id,label}))}
        selected={form.status} onSelect={status=>setForm(value=>({...value,status}))}/>
      {!lockedVersion && <SearchPicker label="Previous version"
        options={[{id:'',label:'None'},...documents.filter(item=>item.id!==form.id && item.status==='current')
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
    <Modal visible={!!pdf} animationType="slide" presentationStyle="pageSheet" onRequestClose={()=>setPdf(null)}>
      {!!pdf && <View style={[styles.container,{flex:1,paddingTop:18}]}>
        <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setPdf(null)}>
          <Text style={styles.backBtnText}>Close PDF</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="link" style={styles.backBtn} onPress={()=>Linking.openURL(pdf).catch(()=>Alert.alert('Could not open PDF'))}>
          <Text style={styles.backBtnText}>Open in browser</Text>
        </TouchableOpacity>
        <WebView source={{uri:pdf}} javaScriptEnabled={false} sharedCookiesEnabled={false}
          allowFileAccess={false} originWhitelist={['https://*']} onShouldStartLoadWithRequest={request=>request.url===pdf}/>
      </View>}
    </Modal>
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
      {!!item.effective_on && <Text style={styles.cardSub}>Effective {dateLabel(item.effective_on)}</Text>}
      {!!item.verified_on && <Text style={styles.cardSub}>Source checked {dateLabel(item.verified_on)}</Text>}
      {!!item.pdf_path && <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>openPdf(item)}>
        <Text style={styles.backBtnText}>View PDF</Text>
      </TouchableOpacity>}
      {!!item.source_url && <TouchableOpacity accessibilityRole="link" accessibilityLabel={'Open official source for '+item.title} style={styles.backBtn}
        onPress={()=>openDocument(item)}><Text style={styles.backBtnText}>Open official source ↗</Text></TouchableOpacity>}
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
