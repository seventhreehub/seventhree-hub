import React, { useRef, useState } from 'react';
import { Alert, Platform, Share, Text, TextInput, TouchableOpacity, useWindowDimensions, View } from 'react-native';
import { printHtml, shareCsv, shareGraphic } from './files';
import { printable, shareText, toCsv } from './report.mjs';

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
  const font=graphicWidth/350;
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
        <View ref={capture} collapsable={false} accessible accessibilityLabel={report.title+' graphic preview'}
          style={{width:graphicWidth,aspectRatio:0.8,alignSelf:'center',justifyContent:'space-between',borderRadius:0,
            backgroundColor:'#13171d',padding:18*font,borderTopWidth:6*font,borderTopColor:'#ff6b24'}}>
          <View>
            <Text style={{color:'#ff8e55',fontSize:14*font,fontWeight:'900'}}>SevenThree Hub</Text>
            <Text numberOfLines={2} style={{color:'#fff',fontSize:24*font,fontWeight:'900',marginVertical:6*font}}>{report.title}</Text>
            <Text numberOfLines={2} style={{color:'#d1d7e0',fontSize:13*font}}>{report.subtitle}</Text>
          </View>
          <View>
            {rows.map((row,i)=><Text key={i} numberOfLines={2}
              style={{color:'#fff',paddingVertical:5*font,fontSize:12*font,borderTopWidth:1,borderTopColor:'#3b424d'}}>
              {row.filter(x=>x!==null && x!=='').join(' · ')}
            </Text>)}
          </View>
          <Text numberOfLines={1} style={{color:'#d1d7e0',fontSize:11*font}}>
            {[report.footer,pageCount>1?'Page '+(current+1)+' of '+pageCount:null].filter(Boolean).join(' · ')}
          </Text>
        </View>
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
