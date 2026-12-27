import TouchableOpacity from '../Action';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Text, TextInput,  View } from 'react-native';
import CalendarField from '../CalendarField';
import { dateLabel } from '../displayDates.mjs';
import { supabase } from '../../supabase';
import { optionalDate, websiteUrl } from './links.mjs';

const blank = {title:'', publisher:'', url:'', description:'', published_on:'', content_type:'match_report'};
const kinds = {match_report:'Match report', preview:'Preview', draw:'Draw', results:'Results',
  announcement:'Announcement', video:'Video', article:'Article'};
const fields = [
  ['title', 'Article title'],
  ['publisher', 'Publisher'],
  ['url', 'Article URL (e.g. example.org/report)'],
  ['description', 'Short description (optional)'],
];

export default function FixtureReports({ eventId, canEdit, styles, brand }) {
  const [reports, setReports] = useState([]);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let active = true;
    supabase.from('fixture_report_links').select('id,title,publisher,url,description,published_on,content_type')
      .eq('event_id', eventId).order('published_on', { ascending:false, nullsFirst:false }).order('created_at')
      .then(({ data, error:problem }) => {
        if (!active) return;
        setError(problem ? 'Could not load external reports.' : '');
        setReports(data || []);
        setLoading(false);
      });
    return () => { active = false; };
  }, [eventId, revision]);

  async function save() {
    if (saving) return;
    const url = websiteUrl(form.url);
    if (!url) return Alert.alert('Check the article URL', 'Enter a website such as example.org/report. HTTP and HTTPS links are supported.');
    if (!form.title.trim() || !form.publisher.trim()) {
      Alert.alert('Check this report', 'Enter an article title and publisher.');
      return;
    }
    let published_on;
    try { published_on = optionalDate(form.published_on); }
    catch (problem) { Alert.alert('Check the date', problem.message); return; }
    setSaving(true);
    const values = { title:form.title.trim(), publisher:form.publisher.trim(), url,
      description:form.description?.trim() || null, published_on, content_type:form.content_type };
    const request = form.id
      ? supabase.from('fixture_report_links').update(values).eq('id', form.id)
      : supabase.from('fixture_report_links').insert({ ...values, event_id:eventId });
    const { data, error:problem } = await request.select('id').maybeSingle();
    setSaving(false);
    if (problem || !data) { Alert.alert('Could not save report', 'Check the fields and your fixture editing permissions.'); return; }
    setForm(null);
    setRevision(value => value + 1);
  }

  function remove(report) {
    Alert.alert('Remove this link?', report.title, [{ text:'Keep', style:'cancel' }, {
      text:'Remove', style:'destructive', onPress:async () => {
        const { data, error:problem } = await supabase.from('fixture_report_links').delete().eq('id', report.id).select('id').maybeSingle();
        if (problem || !data) { Alert.alert('Could not remove report'); return; }
        setRevision(value => value + 1);
      },
    }]);
  }

  if (!canEdit && !reports.length && !error && !loading) return null;
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>External match reports</Text>
      {loading && <ActivityIndicator accessibilityLabel="Loading reports" color={brand.orange}/>}
      {!!error && <TouchableOpacity accessibilityRole="button" onPress={() => setRevision(value => value + 1)}>
        <Text style={styles.backBtnText}>{error} Tap to retry.</Text>
      </TouchableOpacity>}
      {reports.map(report => (
        <View key={report.id} style={styles.sectionRow}>
          <TouchableOpacity accessibilityRole="link" style={styles.backBtn} accessibilityHint="Opens the original article in your browser" onPress={async () => {
            const url = websiteUrl(report.url);
            try {
              if (!url) throw Error();
              Alert.alert('Open external article?', new URL(url).hostname, [
                {text:'Cancel',style:'cancel'},
                {text:'Open browser',onPress:()=>Linking.openURL(url).catch(()=>Alert.alert('Could not open this article'))},
              ]);
            }
            catch { Alert.alert('Could not open this article'); }
          }}>
            <Text style={styles.byline}>{report.title} ↗</Text>
            <Text style={styles.cardSub}>{[report.publisher, websiteUrl(report.url)?.split('/')[2], kinds[report.content_type], dateLabel(report.published_on)].filter(Boolean).join(' · ')}</Text>
          </TouchableOpacity>
          {!!report.description && <Text style={styles.postBody}>{report.description}</Text>}
          {canEdit && <View style={{flexDirection:'row',gap:16}}>
            <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={() => setForm(report)}><Text style={styles.backBtnText}>Edit link</Text></TouchableOpacity>
            <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={() => remove(report)}><Text style={styles.backBtnText}>Remove link</Text></TouchableOpacity>
          </View>}
        </View>
      ))}
      {canEdit && !form && <TouchableOpacity accessibilityRole="button" onPress={() => setForm(blank)}>
        <Text style={styles.backBtnText}>+ Add report link</Text>
      </TouchableOpacity>}
      {canEdit && form && <View style={{gap:8}}>
        <View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>
          {Object.entries(kinds).map(([key,label]) => <TouchableOpacity key={key} accessibilityRole="radio"
            accessibilityState={{selected:form.content_type === key}}
            style={[styles.chip, form.content_type === key && styles.chipSelected]}
            onPress={() => setForm(current => ({ ...current, content_type:key }))}>
            <Text style={styles.chipText}>{label}</Text>
          </TouchableOpacity>)}
        </View>
        {fields.map(([key,label]) => <View key={key}><Text style={styles.label}>{label}</Text><TextInput style={styles.input} accessibilityLabel={label}
          placeholder={label} placeholderTextColor={brand.muted} value={form[key] || ''}
          autoCapitalize={key === 'url' ? 'none' : 'sentences'} keyboardType={key === 'url' ? 'url' : 'default'}
          onChangeText={value => setForm(current => ({ ...current, [key]:value }))}/></View>)}
        <CalendarField label="Publication date (optional)" styles={styles} value={form.published_on}
          onChange={published_on=>setForm(current=>({...current,published_on}))}/>
        <TouchableOpacity accessibilityRole="button" style={styles.primaryBtn} onPress={save} disabled={saving}>
          <Text style={styles.primaryBtnText}>{saving ? 'Saving…' : 'Save report link'}</Text>
        </TouchableOpacity>
        <TouchableOpacity accessibilityRole="button" onPress={() => setForm(null)} disabled={saving}><Text style={styles.backBtnText}>Cancel</Text></TouchableOpacity>
      </View>}
    </View>
  );
}
