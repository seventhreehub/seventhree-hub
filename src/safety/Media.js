import TouchableOpacity from '../Action';
import React,{useEffect,useState} from 'react';
import {Alert,Image,Modal,ScrollView,Text,TextInput,View} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {ImageManipulator,SaveFormat} from 'expo-image-manipulator';
import {supabase,reviewedImage} from '../../supabase';
import {useTheme} from '../../theme';

function Photo(props){
 const [attempt,retry]=useState(0);
 const {asset,caseTicket,official}=props;
 return <PhotoAttempt key={JSON.stringify([asset,caseTicket,official,attempt])} {...props} retry={()=>retry(n=>n+1)}/>;
}
function PhotoAttempt({cover,retry,avatar,asset,review,reason,refresh,report,official=false,caseTicket}){
 const {styles}=useTheme();
 const [source,setSource]=useState(undefined);
 const [zoom,setZoom]=useState(null);
 const [ratio,setRatio]=useState(1);
 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  async function read(){
   try{
    const data=await reviewedImage({asset,caseTicket,official,review},controller.signal);
    if(!active)return;
    if(!data){setSource(null);return;}
    const reader=new FileReader();
    reader.onerror=()=>{if(active)setSource(null);};
    reader.onload=()=>{if(active)setSource(String(reader.result));};
    reader.readAsDataURL(data);
   }catch{ if(active)setSource(null); }
  }
  void read();
  const timer=setTimeout(()=>{active=false;controller.abort();setSource(null);},60000);
  return ()=>{active=false;controller.abort();clearTimeout(timer);};
 },[asset,official,caseTicket,review]);
 if(cover)return source?<Image source={{uri:source}} accessible={false} resizeMethod="resize" style={styles.marketplaceCardImage}/>:
  <View style={[styles.marketplaceCardImage,{justifyContent:'center',alignItems:'center'}]}>
   <Text style={styles.cardSub}>{source===undefined?'Loading photo…':'Preview unavailable'}</Text>
  </View>;
 if(avatar)return source?<Image source={{uri:source}} accessibilityLabel="Your profile photograph" style={{width:64,height:64,borderRadius:32}}/>:null;
 async function decide(approve){
  const {error}=await supabase.rpc('moderate_media',{asset,approve,reason_text:(reason||'').trim()});
  if(error)return Alert.alert('Decision refused','Check the reason and current permissions.');
  refresh();
 }
 return <View style={styles.sectionRow}>
  {source?<Image source={{uri:source}} resizeMode="contain" style={{height:240,borderRadius:10}} accessibilityLabel={official?'Fixture photograph or scoresheet':'Community photograph'}/>:
   source===undefined?<Text accessibilityLiveRegion="polite" style={styles.cardSub}>Loading photo…</Text>:
   <TouchableOpacity style={styles.backBtn} onPress={retry}><Text style={styles.backBtnText}>Photo unavailable or expired · Retry</Text></TouchableOpacity>}
  {official&&source&&<>
   <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setZoom(1)}>
    <Text style={styles.backBtnText}>Open large photo</Text>
   </TouchableOpacity>
   <Modal visible={zoom!==null} onRequestClose={()=>setZoom(null)} animationType="slide">
    <View style={[styles.card,{flex:1,paddingTop:48}]}>
     <View style={styles.rowBetween}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close photo" style={styles.backBtn} onPress={()=>setZoom(null)}>
       <Text style={styles.backBtnText}>Close photo</Text>
      </TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>setZoom(zoom===1?2:1)}>
       <Text style={styles.backBtnText}>{zoom===1?'Zoom in':'Zoom out'}</Text>
      </TouchableOpacity>
     </View>
     <ScrollView nestedScrollEnabled>
      <ScrollView horizontal nestedScrollEnabled>
       <Image accessibilityLabel="Official fixture attachment" source={{uri:source}} resizeMode="contain"
        onLoad={({nativeEvent:{source:image}})=>{if(image.width&&image.height)setRatio(image.height/image.width);}}
        style={{width:zoom===1?760:1520,height:(zoom===1?760:1520)*ratio}}/>
      </ScrollView>
     </ScrollView>
    </View>
   </Modal>
  </>}
  {review?<View>
   {source&&<TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn} onPress={()=>decide(true)}>
    <Text style={styles.manageClubBtnText}>Permissions checked · approve</Text></TouchableOpacity>}
   <TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn} onPress={()=>decide(false)}>
    <Text style={styles.manageClubBtnText}>Remove photo</Text></TouchableOpacity>
  </View>:report&&<TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>{setSource(null);report();}}>
   <Text style={styles.backBtnText}>Report this photo</Text></TouchableOpacity>}
 </View>;
}
function flag(asset,official=false){
 async function report(category){
  const {error}=await supabase.rpc('submit_case',{kind:official?'official_photo':'community_photo',item:asset,category});
  Alert.alert(error?'Report unavailable':'Photo restricted pending review');
 }
 Alert.alert('Report this photo?', 'Choose the concern. Your identity is kept private in the review interface.', [
  {text:'Cancel',style:'cancel'},
  {text:'Unsafe or inappropriate',onPress:()=>report('Unsafe or inappropriate')},
  {text:'Safeguarding concern',onPress:()=>report('Safeguarding concern')},
 ]);
}
export function CasePhoto({ticket}){
 return <Photo caseTicket={ticket}/>;
}
export default function Media(props){
 return <Gallery key={JSON.stringify([props.purpose,props.subject])} {...props}/>;
}
function Gallery({avatar=false,purpose,subject,upload=false,report=flag,reason}){
 const {styles}=useTheme();
 const [assets,setAssets]=useState([]);
 const [limit,setLimit]=useState(2);
 const [revision,reload]=useState(0);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  let active=true;
  supabase.rpc('media_items',{purpose,source_id:subject||null}).then(({data})=>{if(active)setAssets(data||[]);});
  return()=>{active=false;};
 },[purpose,subject,revision]);
 async function choose(){
  setBusy(true);
  try{
   if(await choosePhoto(purpose,subject)) Alert.alert('Submitted for review');
  }catch{Alert.alert('Could not send photo','Check permissions or choose a smaller photo.');}
  finally{setBusy(false);}
 }
 return <>
  {(assets.slice(0,avatar?1:limit)).map(asset=><Photo avatar={avatar} key={asset} asset={asset} report={report?()=>report(asset):null} review={purpose==='queue'} reason={reason} refresh={()=>{setAssets([]);reload(n=>n+1);}}/>)}
  {!avatar&&assets.length>limit&&<TouchableOpacity style={styles.backBtn} onPress={()=>setLimit(n=>n+2)}>
   <Text style={styles.backBtnText}>More photos ({assets.length-limit} remaining)</Text></TouchableOpacity>}
  {upload&&<TouchableOpacity accessibilityRole="button" disabled={busy} style={styles.manageClubBtn}
   onPress={()=>Alert.alert('Permission to share','Only submit sport photos you have permission to use. Check guardian permission and club policy for children. No private details, contact information or location clues.',[{text:'Cancel',style:'cancel'},{text:'I confirm',onPress:choose}])}>
    <Text style={styles.manageClubBtnText}>Submit photo for review</Text></TouchableOpacity>}
 </>;
}


async function choosePhoto(purpose,subject){
 const official=purpose==='official';
 const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],exif:false});
 if(result.canceled)return false;
 const photo=result.assets[0];
 const edge=official?3200:1280;
 const context=ImageManipulator.manipulate(photo.uri);
 if(Math.max(photo.width,photo.height)>edge)context.resize(photo.width>photo.height?{width:edge}:{height:edge});
 const rendered=await context.renderAsync();
 const {uri}=await rendered.saveAsync({format:SaveFormat.JPEG,compress:official?0.92:0.8});
 const body=await (await fetch(uri)).arrayBuffer();
 if(body.byteLength>(official?5242880:1048576))throw new Error('Photo too large');
 const {error}=await supabase.functions.invoke('reviewed-media',{body,headers:{'Content-Type':'image/jpeg',purpose,subject,rights:'confirmed'}});
 if(error)throw error;
 return true;
}

export function ReplyMedia({subject,upload}){
 const {styles}=useTheme();
 const [open,setOpen]=useState(false);
 return <>
  <TouchableOpacity accessibilityRole="button" accessibilityState={{expanded:open}} style={styles.backBtn} onPress={()=>setOpen(!open)}>
   <Text style={styles.backBtnText}>{open?'Hide reply photos':upload?'View or submit reply photos':'View reply photos'}</Text>
  </TouchableOpacity>
  {open&&<Media purpose="reply" subject={subject} upload={upload}/>}
 </>;
}

export function OfficialFixturePhotos({fixture,canManage,editing,resultKey}){
 const {styles}=useTheme();
 const [items,setItems]=useState([]);
 const [version,setVersion]=useState(0);
 const [reason,setReason]=useState('');
 const [replace,setReplace]=useState(null);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  let active=true;
  supabase.rpc('official_attachment_items',{fixture}).then(({data,error})=>{
   if(active)setItems(error?[]:data||[]);
  });
  return()=>{active=false;};
 },[fixture,version,resultKey,canManage]);
 async function upload(){
  setBusy(true);
  try{if(await choosePhoto('official',fixture))setVersion(v=>v+1);}
  catch{Alert.alert('Photo could not be saved','Check fixture permissions and choose a legible JPEG up to 5 MiB.');}
  finally{setBusy(false);}
 }
 async function decide(asset,action){
  setBusy(true);
  try{
   const {error}=await supabase.rpc('decide_official_attachment',{fixture,asset,action,reason_text:reason.trim(),
    replaces:action==='publish'?replace:null});
   if(error){Alert.alert('Decision unavailable','Check fixture permissions, the official result and the review reason.');return;}
   setItems([]);
   setReplace(null);setReason('');setVersion(v=>v+1);
  }finally{setBusy(false);}
 }
 if(!items.length&&!canManage)return null;
 return <View style={styles.secretaryBox}>
  <Text style={styles.cardTag}>OFFICIAL SCORESHEETS & MATCH PHOTOS</Text>
  {canManage&&editing&&<>
   <Text style={styles.cardSub}>Drafts are visible only to fixture managers. Publish only after checking the image for personal information and permission to share with signed-in adults.</Text>
   <TouchableOpacity accessibilityRole="button" disabled={busy} style={styles.manageClubBtn}
    onPress={()=>Alert.alert('Save official attachment draft?','Use a legible image that you are authorised to retain for this fixture.',[
     {text:'Cancel',style:'cancel'},{text:'Save draft',onPress:upload}])}>
    <Text style={styles.manageClubBtnText}>Add scoresheet or match photo</Text>
   </TouchableOpacity>
   {!!items.length&&<TextInput accessibilityLabel="Attachment review reason" placeholder="Review reason (no personal details)" maxLength={500}
    style={styles.input} value={reason} onChangeText={setReason}/>}
  </>}
  {items.map((item,index)=><React.Fragment key={item.id}>
   <Photo asset={item.id} official report={item.state==='published'?()=>flag(item.id,true):undefined}/>
   {canManage&&editing&&<>
    {!!replace&&replace===item.id&&<Text style={styles.cardSub}>Selected for replacement</Text>}
    <Text style={styles.cardSub}>{item.state==='draft'?'Draft':'Published'} · photo {index+1}</Text>
    {item.state==='published'&&<TouchableOpacity accessibilityRole="button" disabled={busy} style={styles.backBtn}
     onPress={()=>setReplace(replace===item.id?null:item.id)}>
     <Text style={styles.backBtnText}>{replace===item.id?'Cancel replacement selection':'Select for replacement'}</Text>
    </TouchableOpacity>}
    {item.state==='draft'&&<TouchableOpacity accessibilityRole="button" disabled={busy||reason.trim().length<5}
     style={styles.manageClubBtn} onPress={()=>Alert.alert('Confirm publication','I checked this photo and its permission to share with signed-in adults.',[
      {text:'Cancel',style:'cancel'},{text:replace?'Replace and publish':'Publish',onPress:()=>decide(item.id,'publish')}])}>
     <Text style={styles.manageClubBtnText}>{replace?'Publish and replace selected photo':'Publish for signed-in adults'}</Text>
    </TouchableOpacity>}
    <TouchableOpacity accessibilityRole="button" disabled={busy||reason.trim().length<5} style={styles.backBtn}
     onPress={()=>Alert.alert('Withdraw photo?','This removes the photo from app delivery and keeps an audit record.',[
      {text:'Cancel',style:'cancel'},{text:'Withdraw',style:'destructive',onPress:()=>decide(item.id,'withdraw')}])}>
     <Text style={styles.backBtnText}>Withdraw photo</Text>
    </TouchableOpacity>
   </>}
  </React.Fragment>)}
 </View>;
}


// One bounded metadata read per visible page. Only mounted covers fetch image bytes.
export function useListingCovers(rows,revision,limit,enabled){
 const ids=enabled?rows.slice(0,limit).map(item=>item.id).join(','):'';
 const [result,setResult]=useState(null);
 useEffect(()=>{
  if(!ids)return;
  let active=true;
  const timer=setTimeout(async()=>{
   const keys=ids.split(',');
   const covers={};
   try {
    for(let i=0;active&&i<keys.length;i+=16){
     const {data,error}=await supabase.rpc('listing_covers',{listing_ids:keys.slice(i,i+16)});
     if(error)break;
     for(const row of data||[])covers[row.listing_id]=row.asset;
    }
   }catch{ /* The listing remains usable offline. */ }
   if(active)setResult({ids,revision,covers});
  },180);
  return ()=>{active=false;clearTimeout(timer);};
 },[ids,revision]);
 return ids&&result?.ids===ids&&result.revision===revision?result.covers:{};
}

export function ListingCover({asset}){
 return <Photo cover asset={asset}/>;
}
