import {SectionCover} from './Insignia';
import React from 'react';
import {View,Text,Image,StyleSheet,Pressable,Linking,Alert} from 'react-native';
import Svg,{Ellipse} from 'react-native-svg';
import {LinearGradient} from 'expo-linear-gradient';
import Motion,{FadeInDown} from 'react-native-reanimated';
import {useTheme} from '../theme';

const white='#fff', ember='#ff8952';
const title={fontSize:30,fontWeight:'900',letterSpacing:-1,color:white};
const label={color:ember,fontSize:11,fontWeight:'900',letterSpacing:1.6,textTransform:'uppercase'};
const row={flexDirection:'row',alignItems:'center',gap:12};
const entrance=FadeInDown.duration(240);
export function Score({value,reduced,style}){
  return <Motion.Text key={String(value)} entering={reduced?undefined:entrance}
    accessibilityLiveRegion="polite" style={[title,{fontVariant:['tabular-nums']},style]}>{value}</Motion.Text>;
}

export function Masthead({children,kicker}){
  const {BRAND,styles}=useTheme();
  if(kicker!=='Trackside'&&kicker!=='Personal')return <SectionCover kicker={kicker}>{children}</SectionCover>;
  return <View style={{flexShrink:1,marginBottom:14,gap:4}}>
    <View style={row}><View style={{width:22,height:3,backgroundColor:BRAND.primary}}/>
      <Text style={[label,{color:BRAND.accent,flexShrink:1}]}>{kicker}</Text></View>
    <Text accessibilityRole="header" style={[styles.sectionTitle,{marginBottom:0}]}>{children}</Text>
  </View>;
}

export function Banner({kicker,name,crest,logo,children}){
  return <LinearGradient start={{x:0,y:0}} end={{x:1,y:1}} colors={['#243957','#101b2c','#351d1c']}
    style={{padding:20,borderRadius:18,overflow:'hidden',gap:14,marginBottom:14}}>
    <View pointerEvents="none" style={{position:'absolute',right:-174,top:-64,transform:[{rotate:'-25deg'}]}}>
      <Svg width={340} height={220}>
        {[0,1,2,3,4,5].map(i=><Ellipse key={i} cx={170} cy={110} rx={160-i*10} ry={100-i*10}
          fill="none" stroke={i===3?ember:'#c4dcff'} strokeOpacity={i===3?0.33:0.13} strokeWidth={i===3?3:1}/>)}
      </Svg>
    </View>
    {!!logo&&<Image accessible={false} blurRadius={30} source={{uri:logo}} style={{position:'absolute',right:-25,top:-40,width:190,height:190,opacity:0.24}}/>}
    <Text style={label}>{kicker}</Text>
    <View style={row}>{crest}<Text accessibilityRole="header" style={[title,{flex:1}]}>{name}</Text></View>
    {children}
  </LinearGradient>;
}

export function Cover({match,display,status,empty,action,reduced}){
  const score=match?.result_summary;
  return <View style={{borderRadius:20,overflow:'hidden',backgroundColor:'#101925'}}>
    <View style={{height:186}}>
      <Image accessible={false} source={require('../assets/gate.jpg')} style={{width:'100%',height:'100%'}}/>
      <LinearGradient colors={['#07122770','#07122700','#101925']} locations={[0,0.52,1]} style={StyleSheet.absoluteFill}/>
      <View style={{position:'absolute',top:14,left:14,right:14,alignItems:'flex-start'}}>
        <Text style={[label,{letterSpacing:1,paddingHorizontal:11,paddingVertical:7,borderRadius:6,backgroundColor:'#09111eee',color:match?.is_live?'#6ef4aa':white}]}>{match?status:'Cycle speedway'}</Text>
      </View>
    </View>
    <View style={{paddingHorizontal:18,paddingBottom:17,gap:8,marginTop:-12}}>
      {match&&<Text style={label}>{match.competition||'Match Centre'}</Text>}
      <Text style={[title,{fontSize:27}]}>{match?match.title||'Upcoming fixture':empty}</Text>
      {!!score&&<Score value={score} reduced={reduced} style={{fontSize:36}}/>}
      {match&&<Text style={{color:'#d7e0ee',fontSize:14,lineHeight:20}}>{[display.local?'Your local time':null,display.compact,match.venue].filter(Boolean).join(' · ')}</Text>}
      <View style={[row,{marginTop:6,borderTopWidth:1,borderColor:'#384658',paddingTop:13}]}>
        {action}<Text style={{marginLeft:'auto',color:ember,fontWeight:'800'}}>{match?'Match details →':'Explore →'}</Text>
      </View>
    </View>
  </View>;
}

function openCredit(url){
  Linking.openURL(url).catch(()=>Alert.alert('Open this page in your browser',url));
}

export function Credits(){
  const {styles}=useTheme();
  return <View style={styles.card}>
    <Text style={styles.cardTitle}>Home photography</Text>
    <Pressable accessibilityRole="link" style={{minHeight:48,justifyContent:'center'}} onPress={()=>openCredit('https://commons.wikimedia.org/wiki/File:Cycle_speedway_gate.jpg')}>
      <Text style={styles.backBtnText}>Cycle speedway gate · Artur Pisarek</Text>
    </Pressable>
    <Text style={styles.cardSub}>Wikimedia Commons. Cropped with a gradient for display.</Text>
    <Pressable accessibilityRole="link" style={{minHeight:48,justifyContent:'center'}} onPress={()=>openCredit('https://creativecommons.org/licenses/by-sa/3.0/')}>
      <Text style={styles.backBtnText}>Photo and crop · CC BY-SA 3.0</Text>
    </Pressable>
  </View>;
}

export function RouteMap({sources,target}){
  const {BRAND:b}=useTheme();
  if(!sources.length)return null;
  return <View style={{marginVertical:10}}>
    {sources.map((source,i)=><View key={i} style={row}>
      <View style={{alignSelf:'stretch',width:14,alignItems:'center',justifyContent:'center'}}>
        <View style={{position:'absolute',top:i===0?'50%':0,bottom:0,width:2,backgroundColor:b.accent}}/>
        <View style={{width:10,height:10,borderWidth:2,borderColor:b.accent,borderRadius:5,backgroundColor:b.surface}}/>
      </View>
      <Text style={{color:b.white,paddingVertical:7,flex:1,fontWeight:'600'}}>{source}</Text>
    </View>)}
    <View style={row}><View style={{width:14,height:14,borderRadius:3,backgroundColor:b.accent}}/>
      <Text style={{color:b.accent,fontWeight:'900',flex:1}}>{target}</Text></View>
  </View>;
}
