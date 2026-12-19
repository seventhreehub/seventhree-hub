import Media, { CasePhoto } from './Media';
import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Alert,AppState,ScrollView,Text,TextInput,TouchableOpacity,View} from 'react-native';
import {readStoredScoringSession,supabase} from '../../supabase';
import OfflineMatchScores from '../scoring/OfflineMatchScores';
import {checkScoringAccount,isScoreNetworkFailure} from '../scoring/scoreAccess';
import {scoringIdentity} from '../scoring/drafts.mjs';
import {scoreVault} from '../scoring/scoreVault';
import {useTheme} from '../../theme';
import Support from './Support';

function Button({label,onPress,disabled=false}){
 const {styles}=useTheme();
 return <TouchableOpacity accessibilityRole="button" disabled={disabled} style={styles.manageClubBtn} onPress={onPress}>
  <Text style={styles.manageClubBtnText}>{label}</Text>
 </TouchableOpacity>;
}
export function Gate({children}){
 const {styles}=useTheme();
 const [access,setAccess]=useState(null);
 const [covered,cover]=useState(false);
 const [deleting,setDeleting]=useState(false);
 const [checkAgain, setCheckAgain]=useState(0);
 useEffect(()=>{
  let live=true, generation=0, currentSession, signedOut=false, denied=false;
  let foreground=AppState.currentState!=='background'&&AppState.currentState!=='inactive';
  async function check(){
   if(!foreground)return;
   const current=++generation;
   const active=()=>live&&current===generation;
   if(signedOut){setAccess({band:'guest'});cover(false);return;}
   const cached=currentSession||await readStoredScoringSession();
   if(!active())return;
   const identity=scoringIdentity(cached);
   if(!identity){
    if(currentSession===null){setAccess({band:'guest'});cover(false);}
    else if(currentSession){setAccess({band:'unavailable'});cover(false);}
    return;
   }
   try{
    const response=await checkScoringAccount(cached);
    if(!active())return;
    if(isScoreNetworkFailure(response)&&!denied){
     const sameStoredSession=scoringIdentity(await readStoredScoringSession());
     if(!active())return;
     setAccess(sameStoredSession?.owner===identity.owner&&sameStoredSession.sessionId===identity.sessionId
       ?{band:'offline_scoring',session:cached,id:identity.owner,sessionId:identity.sessionId}:{band:'unavailable'});
    }else if(currentSession){
     const result=response.error||!response.data?{band:'unavailable'}:{...response.data,id:identity.owner};
     if(result.band!=='adult'){
      denied=true;
      // A known access change must also invalidate cached offline permission.
      void scoreVault.revokeOffline(identity.owner).catch(()=>{});
     }else denied=false;
     setAccess(result);
     if(response.status===401)void supabase.auth.getSession().catch(()=>{});
    }else if(currentSession===null){
     // Auth may have supplied null because an expired token could not refresh
     // at startup. On reconnection let Auth refresh before reopening the Hub.
     setAccess({band:'unavailable'});
     void supabase.auth.getSession().catch(()=>{});
    }
    cover(false);
   }catch{
    if(active()){setAccess({band:'unavailable'});cover(false);}
   }
  }
  const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
   const previous=scoringIdentity(currentSession), next=scoringIdentity(session);
   if(previous?.owner!==next?.owner||previous?.sessionId!==next?.sessionId||event==='SIGNED_OUT'){
    generation++;denied=false;setAccess(null);
   }
   currentSession=session;
   signedOut=event==='SIGNED_OUT';
   if(signedOut&&previous)void scoreVault.revokeOffline(previous.owner).catch(()=>{});
   setTimeout(()=>{if(live)void check();},0);
  });
  const app=AppState.addEventListener('change',state=>{
   foreground=state==='active';
   if(foreground)void check();
   else {generation++;cover(true);}
  });
  const interval=setInterval(check,30000);
  void check();
  return ()=>{live=false;generation++;subscription.unsubscribe();app.remove();clearInterval(interval);};
 },[checkAgain]);
 async function retryDeletion(){
  setDeleting(true);
  try{
   const {error}=await supabase.functions.invoke('delete-account-media',{body:{confirm:'DELETE'}});
   if(error){Alert.alert('Deletion is still pending','Try again shortly or contact support if it continues.');return;}
   await supabase.auth.signOut({scope:'local'});
   Alert.alert('Account deleted');
  }catch{Alert.alert('Deletion unavailable','Try again or contact support.');}
  finally{setDeleting(false);}
 }
 if(!access)return <View accessible accessibilityRole="progressbar" accessibilityLabel="Checking account access" style={styles.container}>
  <ActivityIndicator/>
 </View>;
 if(access.band==='offline_scoring')return <View style={{flex:1,opacity:covered?0:1}}
  pointerEvents={covered?'none':'auto'} accessibilityElementsHidden={covered} importantForAccessibility={covered?'no-hide-descendants':'auto'}>
  <OfflineMatchScores key={access.id+'/'+access.sessionId} session={access.session}
   retry={()=>setCheckAgain(value=>value+1)} signOut={async()=>{
    await scoreVault.revokeOffline(access.id).catch(()=>{});
    const {error}=await supabase.auth.signOut({scope:'local'});
    if(error){setAccess({band:'unavailable'});Alert.alert('Offline scoring locked','Reconnect to complete sign-out.');}
   }}/>
 </View>;
 if(!['guest','adult','junior'].includes(access.band))return <ScrollView style={styles.container} contentContainerStyle={{padding:24,paddingTop:70}}>
  <Text style={styles.sectionTitle}>Account access paused</Text>
  <Text style={styles.postBody}>We could not confirm your access. Contact support for a review, safety concern or deletion request.</Text>
  {!!access.deletion_pending&&<Button label={deleting?'Deleting account…':'Retry account deletion'} disabled={deleting} onPress={retryDeletion}/>}
  <Button label="Check access again" onPress={()=>setCheckAgain(value=>value+1)}/>
  <Support/><Button label="Sign out" onPress={()=>supabase.auth.signOut({scope:'local'})}/>
 </ScrollView>;
 return <View style={{flex:1,opacity:covered?0:1}} pointerEvents={covered?'none':'auto'} accessibilityElementsHidden={covered} importantForAccessibility={covered?'no-hide-descendants':'auto'} key={JSON.stringify(access)}>{children(access)}</View>;
}

export function Registration({value,change}){
 const {styles}=useTheme();
 const [options,setOptions]=useState(null);
 useEffect(()=>{let live=true;supabase.rpc('registration_options').then(({data})=>{if(live)setOptions(data);});return()=>{live=false;};},[]);
 if(!options||options.mode==='closed')return <Text style={styles.cardSub}>Registration currently unavailable.</Text>;
 return <View>
  <Text style={styles.cardTitle}>{options.mode==='invited'?'By invitation only · use your invited email':'Select your age group'}</Text>
  <Text style={styles.cardSub}>You must meet the minimum age in your country. Otherwise continue as a guest.</Text>
  {[['adult','I am 18 or over'],...(options.juniors?[['junior','I am aged 13–17']]:[])].map(([key,label])=>
   <TouchableOpacity accessibilityRole="radio" accessibilityState={{checked:key===value}} key={key} style={styles.manageClubBtn} onPress={()=>change(key)}>
    <Text style={styles.manageClubBtnText}>{key===value?'✓ ':'○ '}{label}</Text>
   </TouchableOpacity>)}
 </View>;
}

function Reason({value,change}){
 const {styles,BRAND}=useTheme();
 return <TextInput multiline maxLength={500} accessibilityLabel="Reason for review" style={styles.input} value={value} onChangeText={change}
  placeholder="Reason for review (no personal details)" placeholderTextColor={BRAND.muted}/>;
}
export function AccountReview({target,refresh}){
 const {styles}=useTheme();
 const [reason,setReason]=useState('');
 const [info,setInfo]=useState(null);
 async function inspect(){
  const {data,error}=await supabase.rpc('account_review_info',{target,purpose:reason.trim()});
  if(error||!data)return Alert.alert('Review unavailable','Check the reason and permissions.');
  setInfo(data);
 }
 function decide(decision){
  Alert.alert('Confirm account change',info.name+' · '+info.band+' / '+info.state+' → '+decision+
   '\nChanging age resets roles and returns memberships to pending. Bans are permanent. Sessions will be closed.',[
   {text:'Cancel',style:'cancel'},{text:'Confirm',style:'destructive',onPress:async()=>{
    const {error}=await supabase.rpc('review_account',{target,decision,expected:info.revision,reason_text:reason.trim(),confirmed:true});
    setInfo(null);setReason('');
    if(error)return Alert.alert('Change refused','Refresh and check the account status.');
    await refresh();Alert.alert('Change recorded');
   }}]);
 }
 return <View style={styles.card}>
  <Text style={styles.cardTitle}>Account safety</Text>
  <Reason value={reason} change={setReason}/>
  {!info?<Button disabled={reason.trim().length<5} label="Review account · logged" onPress={inspect}/>:
   <><Text style={styles.postBody}>{info.name} · {info.band} · {info.state}</Text>
    {info.state!=='banned'&&['junior','adult','disputed',info.state==='active'?'suspended':'active','banned'].filter(d=>d!==info.band).map(d=>
     <Button key={d} label={'Set to '+d} disabled={reason.trim().length<5} onPress={()=>decide(d)}/>)}</>}
 </View>;
}

export function CaseReview({reports,refresh,platform}){
 const {styles}=useTheme();
 const [history,setHistory]=useState([]);
 const [selected,select]=useState(null);
 const [preview,setPreview]=useState('');
 const [reason,setReason]=useState('');
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  const interval=setInterval(refresh,30000);
  const app=AppState.addEventListener('change',state=>{
   select(null);setPreview('');setReason('');
   if(state==='active')void refresh();
  });
  return ()=>{clearInterval(interval);app.remove();};
 },[refresh]);
 async function reload(){
  const {data,error}=await supabase.rpc('case_history');
  setHistory(error?[]:data||[]);select(null);setPreview('');setReason('');await refresh();
 }
 async function inspect(ticket){
  const {data,error}=await supabase.rpc('case_preview',{ticket});
  if(error||!data){await reload();return Alert.alert('Case unavailable');}
  select(ticket);setPreview(data);setReason('');
 }
 function decide(ticket,outcome,label){
  Alert.alert(label+'?', 'This decision will be recorded.', [
   {text:'Cancel',style:'cancel'},{text:'Confirm',onPress:async()=>{
    setBusy(true);
    try{
     const {error}=await supabase.rpc('case_decision',{ticket,outcome,explanation:reason.trim()});
     if(error)Alert.alert('Action unavailable','Refresh the case and check your permissions.');
     await reload();
    }finally{setBusy(false);}
   }},
  ]);
 }
 return <View style={styles.card}>
  <Text style={styles.cardTag}>OPEN REPORTS ({reports.length})</Text>
  <Button label="Refresh reports and history" onPress={reload}/>
  {platform&&<Queue/>}
  {reports.map(r=>{
   const controls=r.appeal?[['uphold','Uphold decision'],['overturn','Overturn decision']]:
    [...(r.confidential?[]:[['escalate','Escalate confidentially']]),['dismiss','Dismiss report'],['remove','Restrict content']];
   return <View key={r.id} style={styles.adminMemberBox}>
    <Text style={styles.cardTitle}>{r.confidential?'Confidential safeguarding':r.reason}</Text>
    <Text style={styles.cardSub}>{r.appeal?'Independent appeal · ':''}{r.content_type.replace(/_/g,' ')} · {r.id}</Text>
    {selected!==r.id?<Button label="Review" onPress={()=>inspect(r.id)}/>:<>
     <Text style={styles.postBody}>{preview}</Text>
     {!r.confidential&&['community_photo','official_photo'].includes(r.content_type)&&<CasePhoto key={r.id} ticket={r.id}/>}
     <Reason value={reason} change={setReason}/>
     {[...controls,['recuse','Step aside for a conflict']].map(([action,label])=>
      <Button key={action} disabled={busy||reason.trim().length<5} label={label} onPress={()=>decide(r.id,action,label)}/>)}
    </>}
   </View>;
  })}
  {!!history.length&&<Text style={styles.cardTag}>RECENT CASE DECISIONS</Text>}
  {history.map((h,i)=><Text key={i} style={styles.cardSub}>
   {h.at_time.slice(0,10)} · {h.ticket.slice(0,8)} · {h.action.replace(/^case /,'')}{h.reason?' · '+h.reason:''}
  </Text>)}
 </View>;
}

export function CaseReceipts(){
 const {styles}=useTheme();
 const [items,setItems]=useState(null);
 const [selected,select]=useState(null);
 const [reason,setReason]=useState('');
 const [busy,setBusy]=useState(false);
 async function refresh(){
  const {data,error}=await supabase.rpc('my_case_receipts');
  if(error){Alert.alert('Case references unavailable');return;}
  setItems(data||[]);
 }
 async function appeal(){
  setBusy(true);
  try{
   const {error}=await supabase.rpc('appeal_case',{ticket:selected,explanation:reason.trim()});
   if(error){Alert.alert('Appeal unavailable');return;}
   select(null);setReason('');await refresh();
  }finally{setBusy(false);}
 }
 return <View style={styles.card}>
  <Button label="Report references and appeals" onPress={refresh}/>
  {items?.length===0&&<Text style={styles.cardSub}>No case references available.</Text>}
  {items?.map(item=><View key={item.id} style={styles.adminMemberBox}>
   <Text style={styles.cardSub}>{item.state} · {item.id}</Text>
   {item.appealable&&selected!==item.id&&<Button label="Request independent review" onPress={()=>{select(item.id);setReason('');}}/>}
   {selected===item.id&&<>
    <Reason value={reason} change={setReason}/>
    <Button disabled={busy||reason.trim().length<5} label="Submit appeal" onPress={appeal}/>
   </>}
  </View>)}
 </View>;
}

export function PrivateLookup({refresh}){
 const {styles}=useTheme();
 const [address,setAddress]=useState('');
 const [purpose,setPurpose]=useState('');
 const [target,setTarget]=useState(null);
 async function lookup(){
  const {data,error}=await supabase.rpc('find_account_for_review',{address,purpose});
  if(error||!data)return Alert.alert('Account unavailable');
  setTarget(data);
 }
 return <View style={styles.card}>
  <Text style={styles.cardTitle}>Confidential account review</Text>
  <TextInput style={styles.input} autoCapitalize="none" accessibilityLabel="Exact account email" placeholder="Exact account email"
   value={address} onChangeText={v=>{setAddress(v);setTarget(null);}}/>
  <Reason value={purpose} change={setPurpose}/>
  <Button label="Find for review" disabled={purpose.trim().length<5} onPress={lookup}/>
  {target&&<AccountReview key={target} target={target} refresh={refresh}/>}
 </View>;
}

export function JuniorSpace({channel,market,report,back,photos,club}){
 const {styles}=useTheme();
 const [topic,setTopic]=useState(null);
 const [message,write]=useState('');
 const [search,setSearch]=useState('');
 const [available,toggle]=useState(true);
 const [rows,setRows]=useState(null);
 const [revision,reload]=useState(0);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  let live=true;

  const request=market?supabase.rpc('junior_catalogue'):supabase.rpc('junior_discussion',{channel,topic});
  request.then(({data,error})=>{if(live){setRows(data||[]);setFailed(!!error);}});
  return()=>{live=false;};
 },[channel,market,topic,revision]);
 async function send(){
  const {error}=await supabase.rpc('submit_discussion',{channel_id:channel,thread_id:topic,message});
  if(error)return Alert.alert('Unable to submit','Use 3–160 characters without links, handles or contact details.');
  write('');Alert.alert('Sent for review');
 }
 const visible=rows?.filter(r=>!market||((!available||!r.is_sold)&&(r.title+' '+r.description).toLowerCase().includes(search.toLowerCase())));
 return <View>
  <Text style={styles.sectionTitle}>{market?'Equipment · browse only':'Reviewed discussion'}</Text>
  {market?<View>
   <Text style={styles.postBody}>Ask a responsible adult to contact sellers from their own account.</Text>
   <TextInput accessibilityLabel="Search listings" value={search} onChangeText={setSearch} style={styles.input} placeholder="Search listings"/>
   <Button label={available?'For sale · show all':'All · show for sale'} onPress={()=>toggle(!available)}/>
  </View>:<>
   <Button label="Back" onPress={()=>{write('');if(topic){setRows(null);setTopic(null);}else back();}}/>
   <TextInput accessibilityLabel="Discussion text" style={styles.input} maxLength={160} value={message} onChangeText={write} placeholder="Keep contact details private"/>
   <Button label={topic?'Submit reply for review':'Submit topic for review'} onPress={send}/>
  </>}
  {!rows?<ActivityIndicator/>:failed?<Button label="Try again" onPress={()=>reload(n=>n+1)}/>:!visible.length?<Text style={styles.cardSub}>No reviewed items to show.</Text>:
   visible.map(r=><View key={r.id} style={styles.card}>
    <Text style={styles.cardTitle}>{market?r.title+' · '+r.price:r.body}</Text>
    {photos&&(market||club&&!topic)&&<Media purpose={market?'listing':'thread'} subject={r.id} upload={!market&&r.mine}/>}
    {market&&<Text style={styles.postBody}>{r.description} · {r.is_sold?'Sold':r.condition}</Text>}
    {!market&&!topic&&<Button label="Read replies" onPress={()=>{write('');setRows(null);setTopic(r.id);}}/>}
    <Button label="Report" onPress={()=>report({id:r.id,type:market?'marketplace_listing':topic?'forum_post':'forum_thread',preview:r.title||r.body})}/>
    {!market&&<Button label="Block author" onPress={async()=>{
     const {error}=await supabase.rpc('junior_block',{channel,topic,item:r.id});
     if(error)return Alert.alert('Block unavailable');
     reload(n=>n+1);
    }}/>}
   </View>)}
 </View>;
}

function Queue(){
 const {styles}=useTheme();
 const [pending,setPending]=useState([]);
 const [reason,edit]=useState('');
 async function refresh(){
  const {data,error}=await supabase.rpc('pending_discussions');
  setPending(data||[]);
  if(error)Alert.alert('Review queue unavailable');
 }
 async function decide(candidate,approve){
  const {error}=await supabase.rpc('decide_discussion',{candidate,approve,reason_text:reason.trim()});
  if(error)Alert.alert('Review refused');
  edit('');await refresh();
 }
 return <View>
  <Button label="Review discussion submissions" onPress={refresh}/>
  <Reason value={reason} change={edit}/>
  <Media purpose="queue" reason={reason}/>
  {pending.length>0&&<>
   <Text style={styles.cardSub}>Check for personal details, unsafe contact and bullying before publication.</Text>
   {pending.map(row=><View key={row.id} style={styles.card}>
    <Text style={styles.postBody}>{row.topic?'Reply':'Topic'} · {row.body}</Text>
    <Button label="Approve for publication" disabled={reason.trim().length<5} onPress={()=>decide(row.id,true)}/>
    <Button label="Reject" disabled={reason.trim().length<5} onPress={()=>decide(row.id,false)}/>
   </View>)}
  </>}
 </View>;
}
