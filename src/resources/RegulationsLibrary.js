import TouchableOpacity from '../Action';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Platform, Text, TextInput,  View } from 'react-native';
import { WebView } from 'react-native-webview';
import { dateLabel } from '../displayDates.mjs';
import { supabase } from '../../supabase';
import { sourceUrl } from './links.mjs';

const categories = {rules:'Rules', supplementary_rules:'Supplementary rules', guidance:'Guidance',
  amendment:'Amendment', entry_form:'Entry form', supporting_document:'Supporting document'};
const statuses = {draft:'Draft', current:'Current', superseded:'Superseded', archived:'Archived'};
const countryNames = {GB:'United Kingdom',AU:'Australia',PL:'Poland',NZ:'New Zealand'};


async function openDocument(item) {
  const url = sourceUrl(item.source_url);
  try { if (!url) throw new Error(); await Linking.openURL(url); }
  catch { Alert.alert('Could not open this source', 'Check your connection or try the official source later.'); }
}

export default function RegulationsLibrary({ leagues, styles, brand, SearchPicker, refreshToken }) {
  const [documents,setDocuments] = useState([]);
  const [associations,setAssociations] = useState([]);
  const [search,setSearch] = useState('');
  const [country,setCountry] = useState('');
  const [region,setRegion] = useState('');
  const [league,setLeague] = useState('');
  const [problem,setProblem] = useState('');
  const [loading,setLoading] = useState(true);
  const [pdf,setPdf] = useState(null);
  const [revision,setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      supabase.from('regulation_documents').select('*').eq('status','current').order('title'),
      supabase.from('league_regulations').select('league_id,regulation_id'),
    ]).then(([docs,links]) => {
      if (!active) return;
      setProblem(docs.error || links.error ? 'Could not load regulations.' : '');
      setDocuments(docs.data || []);
      setAssociations(links.data || []);
      setLoading(false);
    });
    return () => { active = false; };
  }, [revision,refreshToken]);
  const regionOptions = [...new Set(documents.filter(d => !country || d.country_code === country).map(d=>d.region).filter(Boolean))];
  const countryOptions = [...new Set(documents.map(d=>d.country_code).filter(Boolean))];
  const leagueOptions = leagues.map(item=>({id:item.id,label:item.name}));
  const visible = documents.filter(d => d.status==='current' && (!country || d.country_code === country) && (!region || d.region === region)
    && (!league || associations.some(link => link.regulation_id === d.id && link.league_id === league))
    && (!search.trim() || [d.title,d.description,d.issuer,d.country_code,d.region,d.version,categories[d.category]].filter(Boolean)
      .join(' ').toLowerCase().includes(search.trim().toLowerCase())));

  async function openPdf(item) {
    const {data,error}=await supabase.storage.from('regulation-pdfs').createSignedUrl(item.pdf_path,120);
    if (error || !data?.signedUrl) return Alert.alert('Could not open PDF','Try again or use the official source if available.');
    if (Platform.OS==='ios') setPdf(data.signedUrl);
    else Linking.openURL(data.signedUrl).catch(()=>Alert.alert('Could not open PDF','Try again or use the official source if available.'));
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
      <SearchPicker label="Country" options={[{id:'',label:'All countries'},...countryOptions.map(id=>({id,label:countryNames[id]||id}))]}
        selected={country} onSelect={id=>{setCountry(id);setRegion('');}}/>
      {!!regionOptions.length && <SearchPicker label="Region" options={[{id:'',label:'All regions'},...regionOptions.map(id=>({id,label:id}))]}
        selected={region} onSelect={setRegion}/>}
      <SearchPicker label="Competition" options={[{id:'',label:'All competitions'},...leagueOptions]}
        selected={league} onSelect={setLeague}/>
      <TouchableOpacity accessibilityRole="link" style={styles.backBtn} onPress={()=>Linking.openURL('mailto:seventhreehub@gmail.com?subject=Regulations%20or%20scoring').catch(()=>Alert.alert('Contact SevenThree Hub','seventhreehub@gmail.com'))}>
        <Text style={styles.backBtnText}>Send updated rules or scoring requirements →</Text>
        <Text style={styles.cardSub}>seventhreehub@gmail.com</Text>
      </TouchableOpacity>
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
    </View>)}
  </View>;
}
