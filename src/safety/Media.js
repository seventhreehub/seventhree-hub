import React,{useEffect,useState} from 'react';
import {Alert,Image,Text,TouchableOpacity,View} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import {ImageManipulator,SaveFormat} from 'expo-image-manipulator';
import {supabase} from '../../supabase';
import {useTheme} from '../../theme';

function Photo({asset,review,reason,refresh,report}){
 const {styles}=useTheme();
 const [source,setSource]=useState(null);
 useEffect(()=>{
  let active=true;
  async function read(){
   try{
    const {data,error}=await supabase.functions.invoke('reviewed-media',{headers:{asset},body:{}});
    if(error||!data)return;
    const reader=new FileReader();
    reader.onload=()=>{if(active)setSource(String(reader.result));};
    reader.readAsDataURL(data);
   }catch{ /* Never fall back to a public bucket. */ }
  }
  void read();
  const timer=setTimeout(()=>{active=false;setSource(null);},60000);
  return ()=>{active=false;clearTimeout(timer);};
 },[asset]);
 async function decide(approve){
  const {error}=await supabase.rpc('moderate_media',{asset,approve,reason_text:reason.trim()});
  if(error)return Alert.alert('Decision refused','Check the reason and current permissions.');
  refresh();
 }
 return <View style={styles.card}>
  {source?<Image source={{uri:source}} resizeMode="contain" style={{height:240}} accessibilityLabel="Club sport photograph"/>:
   <Text style={styles.cardSub}>Photo unavailable or expired. Reopen to refresh.</Text>}
  {review?<View>
   {source&&<TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn} onPress={()=>decide(true)}>
    <Text style={styles.manageClubBtnText}>Permissions checked · approve</Text></TouchableOpacity>}
   <TouchableOpacity accessibilityRole="button" style={styles.manageClubBtn} onPress={()=>decide(false)}>
    <Text style={styles.manageClubBtnText}>Remove photo</Text></TouchableOpacity>
  </View>:report&&<TouchableOpacity accessibilityRole="button" style={styles.backBtn} onPress={()=>{setSource(null);report();}}>
   <Text style={styles.backBtnText}>Report this photo</Text></TouchableOpacity>}
 </View>;
}
async function flag(asset){
 const {error}=await supabase.rpc('flag_media',{asset});
 Alert.alert(error?'Photo unavailable':'Photo withheld for review');
}
export default function Media({purpose,subject,upload=false,report=flag,reason}){
 const {styles}=useTheme();
 const [assets,setAssets]=useState([]);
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
   const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],exif:false});
   if(result.canceled)return;
   const photo=result.assets[0];
   const context=ImageManipulator.manipulate(photo.uri);
   if(Math.max(photo.width,photo.height)>1280)context.resize(photo.width>photo.height?{width:1280}:{height:1280});
   const rendered=await context.renderAsync();
   const {uri}=await rendered.saveAsync({format:SaveFormat.JPEG,compress:0.8});
   const body=await (await fetch(uri)).arrayBuffer();
   if(body.byteLength>1048576)return Alert.alert('Choose a smaller photo');
   const {error}=await supabase.functions.invoke('reviewed-media',{body,headers:{'Content-Type':'image/jpeg',purpose,subject,rights:'confirmed'}});
   Alert.alert(error?'Upload unavailable':'Submitted for review');
  }catch{Alert.alert('Could not send photo');}finally{setBusy(false);}
 }
 return <>
  {assets.map(asset=><Photo key={asset} asset={asset} report={report?()=>report(asset):null} review={purpose==='queue'} reason={reason} refresh={()=>reload(n=>n+1)}/>)}
  {upload&&<TouchableOpacity accessibilityRole="button" disabled={busy} style={styles.manageClubBtn}
   onPress={()=>Alert.alert('Permission to share','Only submit sport photos you have permission to use. Check guardian permission and club policy for children. No private details, contact information or location clues.',[{text:'Cancel',style:'cancel'},{text:'I confirm',onPress:choose}])}>
    <Text style={styles.manageClubBtnText}>Submit photo for review</Text></TouchableOpacity>}
 </>;
}
