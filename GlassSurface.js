import React,{useEffect,useState} from 'react';
import {AccessibilityInfo,Platform,StyleSheet,View} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {GlassView,isLiquidGlassAvailable,isGlassEffectAPIAvailable} from 'expo-glass-effect';
import {BlurView} from 'expo-blur';
import * as Haptics from 'expo-haptics';

export function selectHaptic(enabled){
  if(!enabled||Platform.OS==='web')return;
  try{Haptics.selectionAsync().catch(()=>{});}catch{}
}
export function useGlassPreferences(){
  const [glassEnabled,setGlass]=useState(false);
  const [hapticsEnabled,setHaptics]=useState(false);
  const [reduceTransparency,setReduceTransparency]=useState(Platform.OS==='ios');
  useEffect(()=>{
    let alive=true;
    AsyncStorage.multiGet(['sth.ui.glass','sth.ui.haptics']).then(entries=>{
      if(!alive)return;
      const prefs=Object.fromEntries(entries);
      setGlass(prefs['sth.ui.glass']!=='off');setHaptics(prefs['sth.ui.haptics']!=='off');
    }).catch(()=>{if(alive){setGlass(true);setHaptics(true);}});
    let subscription;
    if(Platform.OS==='ios'){
      AccessibilityInfo.isReduceTransparencyEnabled().then(value=>{if(alive)setReduceTransparency(value);}).catch(()=>{});
      subscription=AccessibilityInfo.addEventListener('reduceTransparencyChanged',setReduceTransparency);
    }
    return()=>{alive=false;subscription?.remove();};
  },[]);
  function setGlassEnabled(value){setGlass(value);AsyncStorage.setItem('sth.ui.glass',value?'on':'off').catch(()=>{});}
  function setHapticsEnabled(value){setHaptics(value);AsyncStorage.setItem('sth.ui.haptics',value?'on':'off').catch(()=>{});}
  return {glassEnabled,hapticsEnabled,reduceTransparency,setGlassEnabled,setHapticsEnabled};
}
function nativeGlassAvailable(){
  if(Platform.OS!=='ios')return false;
  try{return isGlassEffectAPIAvailable()&&isLiquidGlassAvailable();}catch{return false;}
}
export function GlassBackdrop({enabled,blurTarget,radius=28}){
  const native=enabled&&nativeGlassAvailable();
  const blur=enabled&&!native&&(Platform.OS==='ios'||(Platform.OS==='android'&&Number(Platform.Version)>=31));
  const fill=[StyleSheet.absoluteFillObject,{borderRadius:radius,overflow:'hidden'}];
  return <View pointerEvents="none" style={fill}>
    <View style={[StyleSheet.absoluteFillObject,{backgroundColor:enabled&&(native||blur)?'rgba(19,19,23,0.42)':'#303036'}]}/>
    {native?<GlassView colorScheme="dark" glassEffectStyle="regular" style={fill}/>:blur?<BlurView tint="dark" intensity={65} blurTarget={blurTarget} blurMethod="dimezisBlurViewSdk31Plus" style={fill}/>:null}
    {enabled&&(native||blur)&&<View style={[StyleSheet.absoluteFillObject,{backgroundColor:'rgba(19,19,23,0.2)'}]}/>}
  </View>;
}
