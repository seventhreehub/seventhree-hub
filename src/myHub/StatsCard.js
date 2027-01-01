import React,{useState,useEffect} from 'react';
import {View,Text,Pressable,Linking,Alert,AppState} from 'react-native';
import {Banner} from '../Trackside';
import {useTheme} from '../../theme';
import {loadStats,statsSite} from './linkedStats.mjs';

export function StatsCard({value,retry}){
  const {styles:s}=useTheme();
  const [expanded,show]=useState(false);
  const r=value.record;
  if(!r){
    const message={loading:'Checking your SevenThree Stats link…',pending:'Your rider claim is awaiting review.',
      unlinked:'No approved rider profile linked to this account.',unavailable:'Your linked record could not be verified.'};
    return <View style={s.card}>
      <Text style={s.cardTag}>SEVENTHREE STATS</Text>
      <Text style={s.cardSub}>{message[value.state]}</Text>
      {value.state==='unavailable'&&<Pressable accessibilityRole="button" onPress={retry} style={{minHeight:46,justifyContent:'center'}}>
        <Text style={s.backBtnText}>Check again</Text></Pressable>}
    </View>;
  }
  const link=()=>Linking.openURL(statsSite+'#rider/'+encodeURIComponent(r.id))
    .catch(()=>Alert.alert('Could not open SevenThree Stats','Check your connection and try again.'));
  return <View>
    <Banner name={r.name} kicker="SevenThree Stats  /  Linked">
      <Text style={{color:'#f7faff',fontWeight:'700',fontSize:16}}>{r.club}{r.debut?'  ·  Debut '+r.debut:''}</Text>
      <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,paddingTop:14,borderTopWidth:1,borderColor:'#ffffff42'}}>
        {[[r.events,'Events'],[r.heats,'Heats'],[r.points,'Heat points']].map(([v,key])=>
          <View key={key} style={{flexGrow:1,flexBasis:74}}>
            <Text style={{color:'white',fontSize:29,letterSpacing:-1,fontWeight:'900'}}>{v??'—'}</Text>
            <Text style={{color:'#d5deed',fontSize:13}}>{key}</Text>
          </View>)}
      </View>
      <Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>show(!expanded)}
        style={{minHeight:46,justifyContent:'center'}}>
        <Text style={{color:'#ffab84',fontWeight:'800'}}>{expanded?'Hide career ↑':'View career ↓'}</Text>
      </Pressable>
    </Banner>
    {expanded&&<View style={[s.card,{gap:8}]}>
      <Text style={s.cardTag}>PUBLISHED SPORTING RECORD</Text>
      {!!r.bio&&<Text style={s.postBody}>{r.bio}</Text>}
      {!!r.seasons.length&&<Text style={s.cardSub}>Seasons · {r.seasons.join(', ')}</Text>}
      {r.history.map((h,i)=><Text key={i} style={s.membershipClub}>{[h.club,h.period].filter(Boolean).join(' · ')}</Text>)}
      {!!r.recent.length&&<Text style={s.cardTag}>RECENT EVENT RESULTS</Text>}
      {r.recent.map((item,i)=><Text key={i} style={s.postBody}>{[item.year,item.competition,item.points!=null?item.points+' pts':''].filter(Boolean).join(' · ')}</Text>)}
      <Text style={s.cardSub}>Figures cover published Stats results. Club history is separate from Hub membership.</Text>
      <Pressable accessibilityRole="link" onPress={link} style={{minHeight:46,justifyContent:'center'}}>
        <Text style={s.backBtnText}>Open rider profile on SevenThree Stats →</Text>
      </Pressable>
    </View>}
  </View>;
}

export function LinkedStats({client,owner,refresh}){
  const [version,retry]=useState(0);
  const [result,setResult]=useState(null);
  const key=[owner,refresh,version].join(':');
  useEffect(()=>{
    if(!owner)return;
    let current,timer;
    function read(state){
      clearTimeout(timer);
      current?.abort();
      current=null;
      setResult(null);
      if(state!=='active')return;
      const controller=new AbortController();
      current=controller;
      timer=setTimeout(()=>{
        if(current!==controller)return;
        current=null;
        controller.abort();
        setResult({key,value:{state:'unavailable'}});
      },22000);
      loadStats(client,owner,controller.signal).catch(()=>({state:'unavailable'})).then(value=>{
        if(current!==controller)return;
        clearTimeout(timer);
        setResult({key,value});
      });
    }
    read(AppState.currentState||'active');
    const listener=AppState.addEventListener('change',read);
    return ()=>{listener.remove();clearTimeout(timer);current?.abort();current=null;};
  },[client,key,owner]);
  return owner?<StatsCard key={key} value={result?.key===key?result.value:{state:'loading'}} retry={()=>retry(n=>n+1)}/>:null;
}
