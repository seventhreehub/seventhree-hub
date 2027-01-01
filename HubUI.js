import {LinearGradient} from 'expo-linear-gradient';
import {Insignia} from './src/Insignia';
import {NewsArt} from './src/NewsArt';
import {NewsItem} from './src/NewsFeed';
import Svg,{Path} from 'react-native-svg';
import {Cover,Score} from './src/Trackside';
import {compactSportsLayout, scoreCaption, matchPresentation} from './src/sportsPresentation.mjs';
import {dockColumns,minimumTouchTarget} from './src/mobileQuality.mjs';
import { fixtureDisplay } from './fixtureTimes.mjs';
import React,{useEffect,useState} from 'react';
import {View,Text,StyleSheet,Pressable,Animated,Image,useWindowDimensions} from 'react-native';
import {DARK,LIGHT,useTheme} from './theme';
import { GlassBackdrop, selectHaptic } from './GlassSurface';

const paths={
  home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  calendar:'M5 5H19Q21 5 21 7V19Q21 21 19 21H5Q3 21 3 19V7Q3 5 5 5M7 3V7M17 3V7M3 10H21M8 15H10M14 15H16',
  news:'M4 4H17V19Q17 22 20 21Q22 21 22 19V8H17M20 21H5Q2 21 2 18V4H4M6 8H13V12H6ZM6 16H13',
  clubs:'M2 20V18Q2 14 9 14T16 18V20M9 3A4 4 0 1 1 8.99 3M16 4Q22 7 16 11M18 14Q22 15 22 20',
  person:'M4 21V19Q4 14 12 14T20 19V21M12 3A4 4 0 1 1 11.99 3',
  trophy:'M7 3H17V8Q17 14 12 14T7 8ZM7 5H3Q3 11 8 11M17 5H21Q21 11 16 11M12 14V19M7 21H17',
  market:'M4 8H20L21 21H3ZM8 10V7Q8 3 12 3T16 7V10',
  directory:'M10 3A7 7 0 1 1 9.99 3M15 15L21 21',
  chat:'M3 5Q3 3 5 3H19Q21 3 21 5V15Q21 17 19 17H10L4 21V17H3ZM8 9H16M8 12H13',
  settings:'M3 7H7M13 7H21M10 4A3 3 0 1 1 9.99 4M3 17H11M17 17H21M14 14A3 3 0 1 1 13.99 14',
  admin:'M12 2L21 6Q21 18 12 22Q3 18 3 6ZM8 12L11 15 16 9',
  pin:'M12 22Q4 14 4 10A8 8 0 1 1 20 10Q20 14 12 22ZM12 7A3 3 0 1 1 11.99 7',
  arrow:'M4 12H20M13 5L20 12 13 19',
  alert:'M12 2A10 10 0 1 1 11.99 2M12 7V13M12 17V17.1',
  menu:'M3 6H21M3 12H18M3 18H14',
};
export function HubIcon({name,color,size=23}){
  const {BRAND}=useTheme();
  return <Svg accessible={false} width={size} height={size} viewBox="0 0 24 24">
    <Path d={paths[name]||paths.menu} stroke={color||BRAND.white} strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" fill="none"/>
  </Svg>;
}

const TABS=[{key:'home',label:'Home',icon:'home'},{key:'hub',label:'Matches',icon:'calendar'},{key:'news',label:'News',icon:'news'},{key:'my_clubs',label:'Clubs',icon:'clubs'},{key:'personal',label:'My Hub',icon:'person'}];
export function BottomDock({active,clubRequestsPending=false,navigate,reduceMotion,glassEnabled,blurTarget,hapticsEnabled,bottomInset,onHeight}){
  const {mode}=useTheme();const {s}=HUB_STYLES[mode];
  const {width,fontScale}=useWindowDimensions();
  const wrap=dockColumns(width,fontScale)===3;
  const current=TABS.some(t=>t.key===active)?active:null;
  const index=TABS.findIndex(t=>t.key===current);
  const [rowWidth,setRowWidth]=useState(0);
  const [indicator]=useState(()=>new Animated.Value(Math.max(index,0)));
  const tabWidth=rowWidth/TABS.length;
  useEffect(()=>{
    indicator.stopAnimation();
    if(index<0)return;
    if(reduceMotion){indicator.setValue(index);return;}
    const a=Animated.spring(indicator,{toValue:index,stiffness:270,damping:27,mass:0.85,useNativeDriver:true});
    a.start();return()=>a.stop();
  },[index,reduceMotion,indicator]);
  return <View pointerEvents="box-none" onLayout={e=>onHeight(e.nativeEvent.layout.height)} style={[s.dockOuter,{bottom:bottomInset}]}>
    <View style={s.dock}>
      <GlassBackdrop enabled={glassEnabled} blurTarget={blurTarget} radius={28}/>
      <View style={[s.dockRow,wrap&&{flexWrap:'wrap'}]} onLayout={e=>setRowWidth(e.nativeEvent.layout.width)}>
        {index>=0&&!wrap&&rowWidth>0&&<Animated.View pointerEvents="none" style={[s.tabActive,{width:tabWidth,transform:[{translateX:Animated.multiply(indicator,tabWidth)}]}]}/>}
        {TABS.map(t=><DockTab key={t.key} item={t} wrap={wrap} active={current===t.key} showClubRequests={t.key==='my_clubs'&&clubRequestsPending} reduceMotion={reduceMotion} onPress={()=>{selectHaptic(hapticsEnabled);navigate(t.key);}}/>)}
      </View>
    </View>
  </View>;
}
function DockTab({item,wrap,active,onPress,reduceMotion,showClubRequests=false}){
  const {BRAND,mode}=useTheme();const {s}=HUB_STYLES[mode];
  const [scale]=useState(()=>new Animated.Value(1));
  const press=(toValue)=>{scale.stopAnimation();if(reduceMotion){scale.setValue(1);return;}Animated.spring(scale,{toValue,stiffness:360,damping:24,mass:0.7,useNativeDriver:true}).start();};
  useEffect(()=>()=>scale.stopAnimation(),[scale]);
  return <Pressable accessibilityRole="tab" accessibilityLabel={showClubRequests?'Clubs, join requests awaiting review':item.label} accessibilityState={{selected:active}} onPress={onPress} onPressIn={()=>press(0.92)} onPressOut={()=>press(1)} style={({pressed})=>[s.tab,wrap&&{flexBasis:'33.333%'},wrap&&active&&{backgroundColor:BRAND.selected,borderRadius:19},{opacity:pressed?0.76:1}]}>
    <Animated.View style={{alignItems:'center',gap:4,transform:[{scale}]}}>
      <HubIcon name={item.icon} color={active?BRAND.accent:BRAND.muted} size={22}/>
      {showClubRequests&&<ClubNotificationDot inDock/>}
      <Text style={[s.tabLabel,active&&{color:BRAND.white,fontWeight:'900'}]}>{item.label}</Text>
    </Animated.View>
  </Pressable>;
}
export function ClubNotificationDot({inDock=false}){
  const {mode}=useTheme();const {s}=HUB_STYLES[mode];
  return <View accessible={false} pointerEvents="none" style={[s.clubNotificationDot,inDock&&s.dockNotificationDot]}/>;
}
const SHORTCUTS=[{key:'hub',icon:'calendar',label:'Match Centre',detail:'Fixtures & results',wide:true},{key:'standings',icon:'trophy',label:'Standings',detail:'League tables'},{key:'my_clubs',icon:'clubs',label:'My clubs',detail:'Your club hub'},{key:'marketplace',icon:'market',label:'Marketplace',detail:'Buy & sell'},{key:'featured',icon:'news',label:'Featured',detail:'Stories & creators'}];
export function ClubBadge({name,logoUrl,size=52,alternate=false}){
  const {BRAND}=useTheme();
  const [failedUri,setFailedUri]=useState(null);
  const initials=(name||'Club').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const showLogo=!!logoUrl&&failedUri!==logoUrl;
  return <View accessible={false} style={{width:size,height:size,borderRadius:Math.round(size*0.31),backgroundColor:showLogo?'#FFFFFF':alternate?BRAND.coolBadge:BRAND.warmBadge,borderWidth:1,borderColor:alternate?BRAND.coolBadgeBorder:BRAND.warmBadgeBorder,alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
    {showLogo?<Image accessible={false} accessibilityIgnoresInvertColors source={{uri:logoUrl}} onError={()=>setFailedUri(logoUrl)} resizeMode="contain" style={{width:size-8,height:size-8}}/>:<Text accessible={false} maxFontSizeMultiplier={1.2} style={{color:BRAND.white,fontSize:Math.max(11,Math.round(size*0.37)),fontWeight:'900'}}>{initials}</Text>}
  </View>;
}
function RaceBoard({names,logos,display,presentation,stacked,reduced}){
  if(names.length!==2)return null;
  const value=presentation.scores?presentation.scores.join(' – '):presentation.live?'Live':presentation.summary?'v':display.time||'TBC';
  const team=i=><View style={{flex:stacked?undefined:1,flexDirection:stacked?'row':'column',alignItems:'center',gap:8}}>
    <ClubBadge name={names[i]} logoUrl={logos[i]} size={stacked?34:48} alternate={i===1}/>
    <Text style={{color:'#fff',fontWeight:'800',textAlign:'center',flexShrink:1}}>{names[i]}</Text>
  </View>;
  return <LinearGradient colors={['#263c59','#101a2b','#302640']} start={{x:0,y:0}} end={{x:1,y:1}}
    style={{gap:6,paddingHorizontal:8,paddingVertical:18,borderRadius:14,
    alignItems:stacked?'stretch':'center',flexDirection:stacked?'column':'row'}}>
    {team(0)}
    <Score reduced={reduced} value={value} style={{textAlign:'center',color:presentation.live?'#78fbc1':'#fff',
      fontSize:value.length>8?20:28,maxWidth:stacked?'100%':'45%'}}/>
    {team(1)}
  </LinearGradient>;
}
export function ClubRow({name,count,description}){
  const {BRAND:b,styles:s}=useTheme();
  const icons={'Club information':'pin',Announcements:'news','Training sessions':'calendar',Fixtures:'trophy',
    Availability:'alert',Members:'clubs',Photos:'news','Club discussions':'chat','Club management':'settings','Membership requests':'person'};
  return <View style={{flexDirection:'row',alignItems:'center',gap:12}}>
    <View style={{width:44,height:44,borderRadius:14,backgroundColor:count?b.redSoft:b.orangeSoft,alignItems:'center',justifyContent:'center'}}>
      <HubIcon name={icons[name]||'clubs'} color={count?b.red:b.accent}/>
    </View>
    <View style={{flex:1}}>
      <Text style={s.membershipClub}>{name}{count>0&&<Text style={{color:b.red}}> · {count} pending</Text>}</Text>
      <Text style={s.cardSub}>{description}</Text>
    </View>
    <HubIcon name="arrow" color={b.muted} size={18}/>
  </View>;
}

function RaceStatus({presentation}){
  const {BRAND,mode}=useTheme();const {s}=HUB_STYLES[mode];
  return <View style={[s.statusPill,presentation.live&&{backgroundColor:BRAND.greenSoft,borderColor:BRAND.green}]}>
    <View accessible={false} style={[s.statusDot,{backgroundColor:presentation.live?BRAND.green:BRAND.accent}]}/>
    <Text style={[s.statusText,{color:presentation.live?BRAND.green:BRAND.accent}]}>{presentation.status}</Text>
  </View>;
}

export function ScorePanel({match,reduceMotion=true}) {
  const {mode,BRAND}=useTheme();
  const {extra}=HUB_STYLES[mode];
  return <View style={extra.score}>
    <Text style={[extra.fixtureComp,match.is_live&&{color:BRAND.green}]}>{scoreCaption(match.is_live,match.result_summary)}</Text>
    <Score reduced={reduceMotion} value={match.result_summary} style={[extra.scoreText,{fontSize:String(match.result_summary).length<12?38:24}]}/>
  </View>;
}

export function HomeDashboard({viewerZone,guest,name,match,matchNames,matchLogos=[],hasInterests,latestNews,newsState,announcements,availabilityCount=0,navigate,openMatch,reduceMotion=true,hapticsEnabled}){
  const {BRAND,mode}=useTheme();const {s}=HUB_STYLES[mode];
  const display=fixtureDisplay(match,viewerZone);
  const {width,fontScale}=useWindowDimensions();
  const stacked=compactSportsLayout(width,fontScale);
  const presentation=matchPresentation({live:match?.is_live,summary:match?.result_summary,paired:matchNames.length===2});
  const nextAction=!guest&&!hasInterests?'directory':'hub';
  const openSection=key=>{selectHaptic(hapticsEnabled);navigate(key);};
  return <View style={s.dashboard}>
    <View style={[s.between,{paddingTop:4}]}>
      <Text accessibilityRole="header" style={[s.heroTitle,{flex:1,fontSize:28}]}>{guest?'Trackside':name?'Hi, '+name.trim().split(/\s+/)[0]: 'Welcome back'}</Text>
      <Pressable accessibilityRole="button" onPress={()=>openSection('hub')} style={s.actionTouch}><Text style={s.action}>All matches →</Text></Pressable>
    </View>
    {announcements}
    {availabilityCount>0&&<Pressable accessibilityRole="button" onPress={()=>navigate('hub')} style={({pressed})=>[s.attention,{opacity:pressed?0.7:1}]}><HubIcon name="alert" color={BRAND.accent}/><Text style={[s.shortTitle,{flex:1}]}>{availabilityCount} availability alert{availabilityCount===1?'':'s'}</Text><HubIcon name="arrow" color={BRAND.accent}/></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel={match?['Open fixture',match.title,match.competition,display.compact,match.venue,match.is_live&&'Live provisional',match.result_summary].filter(Boolean).join(', '):nextAction==='directory'?'Find clubs to follow':'Browse fixtures'} onPress={()=>{selectHaptic(hapticsEnabled);if(match)openMatch();else navigate(nextAction);}} style={({pressed})=>[{opacity:pressed?0.83:1}]}>
      <Cover match={match} display={display} status={presentation.status} reduced={reduceMotion}
        empty={guest?'Discover cycle speedway':hasInterests?'No upcoming fixtures yet':'Make the Hub yours'}
        action={<View style={{flexDirection:'row',alignItems:'center',gap:6,flexShrink:1}}>
          {match&&matchNames.length===2?matchNames.map((team,i)=><ClubBadge key={i} size={32} name={team} logoUrl={matchLogos[i]} alternate={!!i}/>):
            <Text style={{color:'#fff',flexShrink:1}}>{match?matchNames.join(' / '):nextAction==='directory'?'Find clubs':'Browse fixtures'}</Text>}
        </View>}/>
    </Pressable>
    <View style={{flexDirection:'row',flexWrap:'wrap',rowGap:14}}>
      {SHORTCUTS.filter(item=>!item.wide).map(item=><Pressable accessibilityRole="button" key={item.key} onPress={()=>openSection(item.key)}
        style={({pressed})=>({width:stacked?'50%':'25%',alignItems:'center',gap:6,opacity:pressed?0.65:1})}>
        <Insignia kind={item.key==='featured'?'photo':item.icon} size={51}/>
        <Text style={{fontSize:12,textAlign:'center',fontWeight:'700',color:BRAND.white}}>{item.label}</Text>
      </Pressable>)}
    </View>
    <View style={s.between}><Text accessibilityRole="header" style={s.sectionHeading}>Latest news</Text><Pressable accessibilityRole="button" accessibilityLabel="View all news" onPress={()=>openSection('news')} style={s.actionTouch}><Text style={s.action}>View all →</Text></Pressable></View>
    {latestNews.length?<View style={s.newsStack}>{latestNews.map(post=><NewsItem key={post.id} post={post} onOpen={()=>openSection('news')}
      date={post.created_at?new Date(post.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''}/>)}</View>:<View style={s.empty}><Text style={s.shortTitle}>{newsState==='error'?'News unavailable':newsState==='ready'?"You're up to date.":'Loading news…'}</Text><Text style={s.caption}>{newsState==='error'?'Open News to try again.':'New notices for your audience will appear here.'}</Text></View>}
    <Pressable accessibilityRole="button" onPress={()=>openSection('forums')} style={({pressed})=>[s.news,{opacity:pressed?0.75:1}]}><View style={s.shortIcon}><HubIcon name="chat" color={BRAND.accent}/></View><View style={{flex:1}}><Text style={s.shortTitle}>Join the conversation</Text><Text style={s.caption}>Discuss everything Cycle Speedway.</Text></View><HubIcon name="arrow" color={BRAND.muted}/></Pressable>
  </View>;
}
function dashboardStyles(BRAND){return StyleSheet.create({
  dashboard:{gap:14,paddingBottom:12},
  intro:{paddingTop:10,paddingBottom:4,gap:8},
  eyebrow:{flexShrink:1,fontSize:11,fontWeight:'800',letterSpacing:1,color:BRAND.accent},
  heroTitle:{fontSize:34,fontWeight:'900',letterSpacing:-1.3,color:BRAND.white},
  body:{color:BRAND.muted,fontSize:14,lineHeight:20},
  caption:{color:BRAND.muted,fontSize:14,lineHeight:20},
  headline:{color:BRAND.white,fontWeight:'800',fontSize:22,letterSpacing:-0.5},
  feature:{backgroundColor:BRAND.feature,borderRadius:24,borderWidth:1,borderColor:BRAND.featureBorder,padding:18,gap:11,overflow:'hidden'},
  featureStripe:{position:'absolute',top:0,left:0,right:0,height:3,backgroundColor:BRAND.accent},
  featureFooter:{borderTopWidth:1,borderTopColor:BRAND.featureBorder,paddingTop:12,flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:8},
  board:{backgroundColor:BRAND.bg,borderRadius:17,padding:13,gap:10,borderWidth:1,borderColor:BRAND.border},
  boardTeams:{flexDirection:'row',gap:10,alignItems:'flex-start'},
  boardTeam:{flex:1,minWidth:0,alignItems:'center',gap:8},
  boardTeamRow:{flexDirection:'row',alignItems:'center',gap:10},
  boardClock:{alignItems:'center',paddingBottom:10,borderBottomWidth:1,borderBottomColor:BRAND.border,gap:3},
  boardTime:{color:BRAND.white,fontSize:23,fontWeight:'900',fontVariant:['tabular-nums'],textAlign:'center'},
  boardScore:{color:BRAND.white,fontSize:31,fontWeight:'900',letterSpacing:-0.8,fontVariant:['tabular-nums'],textAlign:'center',flexShrink:1},
  statusPill:{flexDirection:'row',alignItems:'center',gap:7,alignSelf:'flex-start',borderRadius:20,borderWidth:1,borderColor:BRAND.featureBorder,backgroundColor:BRAND.orangeSoft,paddingHorizontal:10,paddingVertical:6,flexShrink:1},
  statusDot:{width:7,height:7,borderRadius:4},
  statusText:{fontSize:12,fontWeight:'800',flexShrink:1},
  actionTouch:{minHeight:minimumTouchTarget,justifyContent:'center',paddingHorizontal:4},

  between:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',justifyContent:'space-between'},
  matchLine:{flexDirection:'row',alignItems:'center',paddingVertical:16,gap:7},
  teamRow:{flexDirection:'row',alignItems:'center',gap:12},
  stackedMatch:{paddingVertical:12,gap:10},
  versus:{color:BRAND.muted,fontSize:16,fontWeight:'600',paddingHorizontal:8},
  team:{flex:1,alignItems:'center',gap:8,minWidth:0},
  teamName:{color:BRAND.white,textAlign:'center',fontSize:15,fontWeight:'700'},
  matchClock:{flex:1,alignItems:'center',gap:4},
  time:{color:BRAND.white,fontSize:25,fontWeight:'800',fontVariant:['tabular-nums']},
  shortcuts:{flexDirection:'row',flexWrap:'wrap',gap:10},
  shortcut:{alignItems:'flex-start',flexBasis:'47%',flexGrow:1,minWidth:0,borderRadius:20,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,padding:15,gap:8,minHeight:120},
  shortcutWide:{backgroundColor:BRAND.feature,borderColor:BRAND.featureBorder},
  shortcutTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',width:'100%'},
  newsStack:{gap:8},

  shortIcon:{width:40,height:40,borderRadius:13,backgroundColor:BRAND.orangeSoft,alignItems:'center',justifyContent:'center',marginBottom:3},
  shortTitle:{color:BRAND.white,fontSize:16,fontWeight:'700',letterSpacing:-0.2},
  sectionHeading:{flexShrink:1,color:BRAND.white,fontSize:22,fontWeight:'800',letterSpacing:-0.5},
  action:{color:BRAND.accent,fontWeight:'700',fontSize:14},
  news:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,borderRadius:18,padding:15},
  empty:{borderRadius:22,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,padding:18,gap:5},
  attention:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:20,padding:15,backgroundColor:BRAND.orangeSoft,borderWidth:1,borderColor:BRAND.featureBorder},
  dockOuter:{position:'absolute',left:12,right:12,paddingBottom:7,paddingTop:4,zIndex:10},
  dock:{borderRadius:29,borderWidth:1,borderColor:BRAND.dockBorder,padding:5,shadowColor:'#000',shadowOpacity:0.32,shadowOffset:{width:0,height:5},shadowRadius:14,elevation:8,backgroundColor:'transparent'},
  dockRow:{flexDirection:'row',alignItems:'stretch',position:'relative'},
  tab:{flex:1,minHeight:56,minWidth:0,alignItems:'center',justifyContent:'center',paddingHorizontal:1,paddingVertical:5},
  tabActive:{position:'absolute',left:0,top:0,bottom:0,borderRadius:21,backgroundColor:BRAND.dockSelection,borderWidth:1,borderColor:BRAND.dockSelectionBorder},
  tabLabel:{fontSize:11,fontWeight:'700',color:BRAND.muted,textAlign:'center'},
  clubNotificationDot:{width:8,height:8,borderRadius:4,backgroundColor:BRAND.red},
  dockNotificationDot:{position:'absolute',top:0,left:'50%',marginLeft:9},
});}

export function AuthBrand(){
  return <View style={{backgroundColor:'#0e1b31',overflow:'hidden',borderRadius:20,marginBottom:18}}>
    <NewsArt category="Events"/>
    <View style={{flexDirection:'row',alignItems:'center',padding:16,gap:12}}>
      <Image source={require('./assets/icon.png')} style={{width:50,height:50,borderRadius:14}} resizeMode="contain" accessible={false}/>
      <View style={{flex:1}}>
        <Text accessibilityRole="header" style={{color:'#fff',fontSize:25,fontWeight:'900',fontStyle:'italic'}}>SevenThree <Text style={{color:'#ff986a'}}>HUB</Text></Text>
        <Text style={{color:'#cad7e9',fontSize:14}}>Your home for cycle speedway</Text>
      </View>
    </View>
  </View>;
}
export function MonthHeader({label,count,expanded,onPress,reduceMotion,hapticsEnabled}){
  const {BRAND,mode}=useTheme();const {extra}=HUB_STYLES[mode];
  const [v]=useState(()=>new Animated.Value(expanded?1:0));
  useEffect(()=>{if(reduceMotion){v.setValue(expanded?1:0);return;}const a=Animated.timing(v,{toValue:expanded?1:0,duration:180,useNativeDriver:true});a.start();return()=>a.stop();},[expanded,reduceMotion,v]);
  return <Pressable accessibilityRole="button" accessibilityState={{expanded}} accessibilityLabel={label+', '+count+' matches'} onPress={()=>{selectHaptic(hapticsEnabled);onPress();}} style={({pressed})=>[extra.month,{opacity:pressed?0.75:1}]}>
    <View style={extra.monthIcon}><HubIcon name="calendar" color={BRAND.accent}/></View>
    <View style={{flex:1}}><Text style={extra.monthTitle}>{label}</Text><Text style={extra.meta}>{count} {count===1?'match':'matches'}</Text></View>
    <Animated.View style={{transform:[{rotate:v.interpolate({inputRange:[0,1],outputRange:['0deg','90deg']})}]}}><HubIcon name="arrow" color={BRAND.muted} size={21}/></Animated.View>
  </Pressable>;
}
export function FixtureCard({viewerZone,match,names,logos=[],past=false,reduceMotion=true,onOpen,onShare}){
  const {BRAND,mode}=useTheme();const {s,extra}=HUB_STYLES[mode];
  const timing=fixtureDisplay(match,viewerZone);
  const presentation=matchPresentation({live:match.is_live,summary:match.result_summary,paired:names.length===2,past});
  const readable=timing.compact.replace(/^(\d{2})-(\d{2})-(\d{4})/,(_,d,m,y)=>Number(d)+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m)-1]+' '+y);
  const {width,fontScale}=useWindowDimensions();
  const stacked=compactSportsLayout(width,fontScale);
  return <View style={[extra.fixture,presentation.live&&{borderColor:BRAND.green}]}>
    <View style={extra.fixtureTop}>
      <View style={{flex:1,gap:7}}>
        <RaceStatus presentation={presentation}/>
        <Text style={extra.fixtureComp}>{(match.competition||'Cycle Speedway').toUpperCase()}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={'Share '+match.title} onPress={onShare} style={({pressed})=>[extra.share,{opacity:pressed?0.6:1}]}><Text style={{color:BRAND.accent,fontWeight:'700',fontSize:13}}>Share</Text></Pressable>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={[match.title,presentation.status,presentation.summary,timing.compact,match.venue].filter(Boolean).join(', ')} accessibilityHint="Opens match details" onPress={onOpen} style={({pressed})=>({opacity:pressed?0.7:1,gap:10})}>
      <Text style={[extra.fixtureTitle,{marginTop:0}]}>{match.title}</Text>
      {names.length===2?<RaceBoard names={names} logos={logos} display={timing} presentation={presentation} stacked={stacked} reduced={reduceMotion}/>:names.length>0?<Text style={extra.meta}>{names.join(' / ')}</Text>:null}
      {!!presentation.summary&&!presentation.scores&&<ScorePanel match={match} reduceMotion={reduceMotion}/>}
      <View style={{gap:5}}>
        <Text style={[s.teamName,{textAlign:'left'}]}>{(timing.local?'Your local time · ':'')+readable}</Text>
        {match.venue&&<View style={{flexDirection:'row',alignItems:'center',gap:5}}><HubIcon name="pin" size={16} color={BRAND.muted}/><Text style={[extra.meta,{flex:1}]}>{match.venue}</Text></View>}
      </View>
      <View style={extra.fixtureFooter}>
        <Text style={[extra.meta,{flex:1}]}>{[match.match_report && 'Report',match.scoresheet_urls?.length>0 && 'Photos / scoresheets'].filter(Boolean).join(' · ')}</Text>
        <Text style={[s.action,{flexShrink:1}]}>View match →</Text>
      </View>
    </Pressable>
  </View>;
}
function detailStyles(BRAND){return StyleSheet.create({
  auth:{alignItems:'center',paddingHorizontal:16,paddingVertical:24,marginBottom:18,gap:12,overflow:'hidden',borderRadius:24,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border},
  authGlow:{position:'absolute',width:190,height:190,borderRadius:95,top:-90,right:-60,backgroundColor:'rgba(255,110,55,0.12)'},
  authBadge:{width:88,height:88,borderRadius:25,backgroundColor:'#191919',alignItems:'center',justifyContent:'center',marginBottom:4,overflow:'hidden'},
  authNumber:{fontSize:35,fontWeight:'900',fontStyle:'italic',color:BRAND.white,letterSpacing:-2},
  authTitle:{fontSize:27,fontWeight:'900',fontStyle:'italic',color:BRAND.white,letterSpacing:-0.7,textAlign:'center'},
  authSub:{color:BRAND.muted,fontSize:14,textAlign:'center'},
  month:{flexDirection:'row',alignItems:'center',gap:12,borderRadius:18,padding:12,backgroundColor:BRAND.surfaceElevated,borderWidth:1,borderColor:BRAND.border,marginBottom:8},
  monthIcon:{width:42,height:42,borderRadius:15,backgroundColor:BRAND.orangeSoft,alignItems:'center',justifyContent:'center'},
  monthTitle:{color:BRAND.white,fontSize:18,fontWeight:'800',letterSpacing:-0.3},
  meta:{color:BRAND.muted,fontSize:13,lineHeight:19},
  fixture:{backgroundColor:BRAND.surface,borderRadius:16,borderWidth:1,borderColor:BRAND.border,padding:16,marginBottom:12,gap:8},
  fixtureFooter:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10,borderTopWidth:1,borderTopColor:BRAND.border,marginTop:12,paddingTop:12},
  fixtureTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  fixtureComp:{color:BRAND.accent,fontSize:11,fontWeight:'800',letterSpacing:0.6},
  share:{minHeight:minimumTouchTarget,minWidth:minimumTouchTarget,paddingHorizontal:11,alignItems:'center',justifyContent:'center',backgroundColor:BRAND.surfaceElevated,borderRadius:12},
  fixtureTitle:{color:BRAND.white,fontWeight:'800',fontSize:20,marginTop:8,letterSpacing:-0.3},
  live:{color:BRAND.green,fontSize:11,fontWeight:'800'},
  score:{backgroundColor:BRAND.surfaceElevated,borderRadius:16,padding:15,alignItems:'center',gap:6,marginBottom:10},
  scoreText:{color:BRAND.white,fontSize:26,fontVariant:['tabular-nums'],letterSpacing:-0.6,fontWeight:'800',textAlign:'center'},
});}
const HUB_STYLES={dark:{s:dashboardStyles(DARK),extra:detailStyles(DARK)},light:{s:dashboardStyles(LIGHT),extra:detailStyles(LIGHT)}};

export function DashboardSkeleton({reduceMotion}){
  const {BRAND,mode}=useTheme();const {s}=HUB_STYLES[mode];
  const [pulse]=useState(()=>new Animated.Value(0.62));
  useEffect(()=>{
    if(reduceMotion){pulse.setValue(0.72);return;}
    const a=Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:760,useNativeDriver:true}),Animated.timing(pulse,{toValue:0.55,duration:760,useNativeDriver:true})]),{iterations:2});
    a.start();return()=>a.stop();
  },[reduceMotion,pulse]);
  const bar=(width,height=14)=><View style={{width,height,borderRadius:height/2,backgroundColor:BRAND.skeleton}}/>;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel="Loading your dashboard" style={{gap:14,paddingTop:12}}>
    <Text style={s.caption}>Loading your Hub…</Text>
    <Animated.View pointerEvents="none" accessible={false} style={{opacity:pulse,gap:14}}>
      {bar('76%',32)}{bar('64%')}
      <View style={{backgroundColor:BRAND.surface,borderRadius:27,padding:19,gap:17}}>{bar('46%')}<View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}>{bar(52,52)}{bar('35%',24)}{bar(52,52)}</View>{bar('72%')}</View>
      <View style={s.shortcuts}>{[0,1,2,3].map(i=><View key={i} style={[s.shortcut,{height:116}]}>{bar(36,36)}{bar('65%')}{bar('48%',10)}</View>)}</View>
      {bar('42%',24)}<View style={[s.news,{height:92}]}>{bar(42,42)}<View style={{flex:1,gap:12}}>{bar('80%')}{bar('60%')}</View></View>
    </Animated.View>
  </View>;
}

export function AppearancePicker(){
  const {appearance,setAppearance,BRAND}=useTheme();
  return <View style={{gap:8}}>
    <Text style={{color:BRAND.muted,fontSize:12,fontWeight:'700'}}>Appearance</Text>
    <View style={{flexDirection:'row',gap:6,backgroundColor:BRAND.bg,borderRadius:18,padding:5,borderWidth:1,borderColor:BRAND.border}}>
      {[['light','Light'],['dark','Dark'],['system','System']].map(([key,label])=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:appearance===key}} onPress={()=>setAppearance(key)} style={({pressed})=>({flex:1,minHeight:minimumTouchTarget,justifyContent:'center',alignItems:'center',backgroundColor:appearance===key?BRAND.selected:'transparent',borderRadius:14,opacity:pressed?0.7:1,paddingHorizontal:3})}><Text style={{fontSize:13,fontWeight:'800',color:appearance===key?BRAND.white:BRAND.muted,textDecorationLine:appearance===key?'underline':'none'}}>{label}</Text></Pressable>)}
    </View>
  </View>;
}
export function SectionSkeleton({title,reduceMotion}){
  const {BRAND,mode}=useTheme();const {s}=HUB_STYLES[mode];
  const [pulse]=useState(()=>new Animated.Value(0.75));
  useEffect(()=>{
    if(reduceMotion){pulse.setValue(0.8);return;}
    const anim=Animated.loop(Animated.sequence([Animated.timing(pulse,{toValue:1,duration:760,useNativeDriver:true}),Animated.timing(pulse,{toValue:0.58,duration:760,useNativeDriver:true})]),{iterations:2});
    anim.start();return()=>anim.stop();
  },[reduceMotion,pulse]);
  const bar=(width,height)=> <View style={{width,height,borderRadius:height/2,backgroundColor:BRAND.skeleton}}/>;
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={'Loading '+title} style={{gap:12,paddingBottom:12}}>
    <Text style={s.sectionHeading}>{title}</Text><Text style={s.caption}>Loading…</Text>
    <Animated.View pointerEvents="none" style={{opacity:pulse,gap:12}}>{[0,1,2].map(i=><View key={i} style={[s.empty,{gap:12}]}>{bar('40%',11)}{bar('78%',20)}{bar('93%',12)}{bar('56%',12)}</View>)}</Animated.View>
  </View>;
}
