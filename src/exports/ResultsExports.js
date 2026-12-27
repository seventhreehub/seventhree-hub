import TouchableOpacity from '../Action';
import React, { useRef, useState } from 'react';
import { Alert, Platform, Share, Text, TextInput,  useWindowDimensions, View } from 'react-native';
import { printHtml, shareCsv, shareGraphic } from './files';
import { printable, shareText, toCsv } from './report.mjs';

import PublicityCard from './PublicityCard';

const pageSize=8;

export default function ResultsExports({ report, styles, brand, allowNote=false }) {
  const [expanded,setExpanded]=useState(false);
  const [busy,setBusy]=useState(false);
  const [page,setPage]=useState(0);
  const [note,setNote]=useState('');
  const capture=useRef(null);
  const {width}=useWindowDimensions();
  if (!report?.rows?.length) return null;
  const pageCount=Math.ceil(report.rows.length/pageSize);
  const current=Math.min(page,pageCount-1);
  const rows=report.rows.slice(current*pageSize,(current+1)*pageSize);
  const graphicWidth=Math.min(Math.max(220,width-68),450);
  async function run(job) {
    if (busy) return;
    setBusy(true);
    try { await job(); }
    catch(error) { Alert.alert('Could not export',error?.message || 'Try again.'); }
    finally { setBusy(false); }
  }
  function exportGraphic() {
    const preview=capture.current;
    if (preview) void run(()=>shareGraphic(preview));
  }
  const button=(label,onPress)=><TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={onPress} disabled={busy}>
    <Text style={styles.backBtnText}>{label}</Text>
  </TouchableOpacity>;
  return (
    <View style={styles.adminMemberBox}>
      {button(expanded?'Close sharing tools':'Share, print or make a graphic',()=>setExpanded(!expanded))}
      {expanded && <>
        {allowNote && <TextInput accessibilityLabel="Optional organiser report" style={styles.input}
          placeholder="Optional organiser report for the text summary" placeholderTextColor={brand.muted} maxLength={6000} multiline
          value={note} onChangeText={setNote}/>}
        <View style={{flexDirection:'row',flexWrap:'wrap',columnGap:12}}>
          {button('Share summary',()=>run(async ()=>{
            const message=shareText(report,note.trim());
            if (Platform.OS==='web' && globalThis.navigator?.clipboard) await navigator.clipboard.writeText(message);
            else await Share.share({title:report.title,message});
          }))}
          {button('CSV',()=>run(()=>shareCsv(toCsv(report.columns,report.rows))))}
          {button('Print',()=>run(()=>printHtml(printable(report))))}
        </View>
        <PublicityCard report={report} rows={rows} current={current} pageCount={pageCount}
          graphicWidth={graphicWidth} captureRef={capture}/>
        {pageCount>1 && <View style={{flexDirection:'row',gap:14}}>
          {current>0 && button('Previous graphic page',()=>setPage(current-1))}
          {current+1<pageCount && button('Next graphic page',()=>setPage(current+1))}
        </View>}
        {Platform.OS!=='web' && <TouchableOpacity accessibilityRole="button" style={styles.backBtn}
          onPress={exportGraphic} disabled={busy}><Text style={styles.backBtnText}>Share PNG</Text></TouchableOpacity>}
      </>}
    </View>
  );
}
