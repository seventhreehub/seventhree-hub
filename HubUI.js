import {compactSportsLayout, scoreCaption} from './src/sportsPresentation.mjs';
import {dockColumns,minimumTouchTarget} from './src/mobileQuality.mjs';
import { fixtureDisplay } from './fixtureTimes.mjs';
import React,{useEffect,useState} from 'react';
import {View,Text,StyleSheet,Pressable,Animated,Image,useWindowDimensions} from 'react-native';
import {DARK,LIGHT,useTheme} from './theme';
import { GlassBackdrop, selectHaptic } from './GlassSurface';

// A small, consistent line-icon set drawn with core React Native views.
// No extra native modules or fonts are needed in Expo Go.
export function HubIcon({name,color:iconColor,size=23}){
  const {BRAND}=useTheme();
  const color=iconColor||BRAND.white;
  const line=(x,y,w,angle=0,key='')=><View key={key||[x,y,w,angle].join(':')} style={{position:'absolute',left:x,top:y,width:w,height:1.8,backgroundColor:color,borderRadius:1,transform:[{rotate:angle+'deg'}]}}/>;
  const rect=(x,y,w,h,r=3,key='r')=><View key={key} style={{position:'absolute',left:x,top:y,width:w,height:h,borderWidth:1.7,borderColor:color,borderRadius:r}}/>;
  const dot=(x,y,d,key='d')=><View key={key} style={{position:'absolute',left:x,top:y,width:d,height:d,borderWidth:1.6,borderColor:color,borderRadius:d/2}}/>;
  let parts;
  switch(name){
    case 'person':parts=[dot(8,2,8),rect(4,13,16,9,5)];break;
    case 'home':parts=[line(1,7,12,-43),line(11,7,12,43),rect(5,10,14,12,2),rect(10,15,5,7,1,'door')];break;
    case 'calendar':parts=[rect(3,5,18,17),line(6,10,12),line(6,3,5,90),line(13,3,5,90),line(7,15,3),line(14,15,3)];break;
    case 'news':parts=[rect(3,3,18,19),rect(6,7,5,5,1,'photo'),line(14,7,4),line(14,11,4),line(6,16,12),line(6,19,8)];break;
    case 'clubs':parts=[dot(5,3,7),dot(15,5,6,'other'),rect(2,13,13,9,5),rect(16,14,6,8,3,'otherbody')];break;
    case 'trophy':parts=[rect(7,2,10,12,4),rect(2,4,5,7,3,'left'),rect(17,4,5,7,3,'right'),line(9,17,6,90),line(6,22,12)];break;
    case 'market':parts=[rect(3,8,18,14),rect(8,3,8,8,4,'handle')];break;
    case 'directory':parts=[dot(2,2,20),rect(8,2,8,20,4),line(3,11,18)];break;
    case 'chat':parts=[rect(2,3,20,15,5),line(3,19,7,-45),line(6,8,12),line(6,12,8)];break;
    case 'settings':parts=[dot(4,4,16),dot(9,9,6,'center'),line(9,1,6),line(9,22,6),line(0,11,5),line(19,11,5)];break;
    case 'admin':parts=[rect(5,10,14,12),rect(8,2,8,10,4,'shackle'),dot(10,14,4)];break;
    case 'pin':parts=[dot(5,2,14),dot(10,7,4,'center'),line(5,16,9,52),line(11,16,9,-52)];break;
    case 'arrow':parts=[line(5,12,15),line(13,8,8,45),line(13,16,8,-45)];break;
    case 'alert':parts=[dot(3,3,18),line(9,8,6,90),dot(11,16,2,'point')];break;
    default:parts=[line(3,6,18),line(3,12,18),line(3,18,18)];
  }
  return <View accessible={false} style={{width:size,height:size,alignItems:'center',justifyContent:'center'}}><View style={{width:24,height:24,transform:[{scale:size/24}]}}>{parts}</View></View>;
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
      <HubIcon name={item.icon} color={active?BRAND.white:BRAND.muted} size={22}/>
      {showClubRequests&&<ClubNotificationDot inDock/>}
      <Text style={[s.tabLabel,active&&{color:BRAND.white,fontWeight:'900',textDecorationLine:'underline'}]}>{item.label}</Text>
    </Animated.View>
  </Pressable>;
}
export function ClubNotificationDot({inDock=false}){
  const {mode}=useTheme();const {s}=HUB_STYLES[mode];
  return <View accessible={false} pointerEvents="none" style={[s.clubNotificationDot,inDock&&s.dockNotificationDot]}/>;
}
const SHORTCUTS=[{key:'standings',icon:'trophy',label:'Standings'},{key:'hub',icon:'calendar',label:'Fixtures'},{key:'my_clubs',icon:'clubs',label:'My Clubs'},{key:'marketplace',icon:'market',label:'Marketplace'}];
export function ClubBadge({name,logoUrl,size=52,alternate=false}){
  const {BRAND}=useTheme();
  const [failedUri,setFailedUri]=useState(null);
  const initials=(name||'Club').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const showLogo=!!logoUrl&&failedUri!==logoUrl;
  return <View accessible={false} style={{width:size,height:size,borderRadius:Math.round(size*0.31),backgroundColor:showLogo?'#FFFFFF':alternate?BRAND.coolBadge:BRAND.warmBadge,borderWidth:1,borderColor:alternate?BRAND.coolBadgeBorder:BRAND.warmBadgeBorder,alignItems:'center',justifyContent:'center',overflow:'hidden'}}>
    {showLogo?<Image accessible={false} accessibilityIgnoresInvertColors source={{uri:logoUrl}} onError={()=>setFailedUri(logoUrl)} resizeMode="contain" style={{width:size-8,height:size-8}}/>:<Text accessible={false} maxFontSizeMultiplier={1.2} style={{color:BRAND.white,fontSize:Math.max(11,Math.round(size*0.37)),fontWeight:'900'}}>{initials}</Text>}
  </View>;
}
function ClubMark({name,index,logoUrl,stacked}){
  const {mode}=useTheme();const {s}=HUB_STYLES[mode];
  return <View style={stacked?s.teamRow:s.team}><ClubBadge name={name} logoUrl={logoUrl} size={stacked?38:56} alternate={index%2===1}/><Text style={[s.teamName,stacked&&{flex:1,textAlign:'left'}]}>{name}</Text></View>;
}
function MatchLine({names,logos,stacked,children}) {
  const {mode}=useTheme();
  const {s}=HUB_STYLES[mode];
  const team=index=><ClubMark name={names[index]} index={index} logoUrl={logos[index]} stacked={stacked}/>;
  return <View style={stacked?s.stackedMatch:s.matchLine}>
    {team(0)}
    {children}
    {team(1)}
  </View>;
}

export function ScorePanel({match,reduceMotion=true}) {
  const {mode,BRAND}=useTheme();
  const {extra}=HUB_STYLES[mode];
  return <View style={extra.score}>
    <Text style={[extra.fixtureComp,match.is_live&&{color:BRAND.green}]}>{scoreCaption(match.is_live,match.result_summary)}</Text>
    {reduceMotion ? <Text accessibilityLiveRegion="polite" style={extra.scoreText}>{match.result_summary}</Text>
      : <UpdatedScore match={match} style={extra.scoreText}/>}
  </View>;
}

function UpdatedScore({match,style}) {
  const [opacity]=useState(()=>new Animated.Value(1));
  const previous=React.useRef({id:match.id,score:match.result_summary});
  useEffect(()=>{
    const changed=previous.current.id===match.id && previous.current.score!==match.result_summary;
    previous.current={id:match.id,score:match.result_summary};
    if(!changed)return;
    opacity.setValue(0.72);
    const animation=Animated.timing(opacity,{toValue:1,duration:200,useNativeDriver:true});
    animation.start();
    return ()=>animation.stop();
  },[match.id,match.result_summary,opacity]);
  return <Animated.Text accessibilityLiveRegion="polite" style={[style,{opacity}]}>{match.result_summary}</Animated.Text>;
}

export function HomeDashboard({viewerZone,guest,name,match,matchNames,matchLogos=[],hasInterests,latestNews,newsState,announcements,availabilityCount=0,openAvailability,navigate,openMatch,hapticsEnabled}){
  const {BRAND,mode}=useTheme();const {s}=HUB_STYLES[mode];
  const display=fixtureDisplay(match,viewerZone);
  const {width,fontScale}=useWindowDimensions();
  const stacked=compactSportsLayout(width,fontScale);
  const time=display.time||'TBC';
  const day=display.shortDate||display.compact;
  return <View style={s.dashboard}>
    <View style={s.intro}>
      <Text accessibilityRole="header" style={s.heroTitle}>{guest?'Welcome to the Hub.':name?'Welcome back, '+name.trim().split(/\s+/)[0]+'.':'Welcome back.'}</Text>
    </View>
    {announcements}
    {availabilityCount>0&&<Pressable accessibilityRole="button" onPress={openAvailability} style={({pressed})=>[s.attention,{opacity:pressed?0.7:1}]}><HubIcon name="alert" color={BRAND.accent}/><Text style={[s.shortTitle,{flex:1}]}>{availabilityCount} availability alert{availabilityCount===1?'':'s'}</Text><HubIcon name="arrow" color={BRAND.accent}/></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel={match?['Open fixture',match.title,match.competition,display.compact,match.venue,match.is_live&&'Live provisional',match.is_live&&match.result_summary].filter(Boolean).join(', '):!guest&&!hasInterests?'Find clubs to follow':'Browse fixtures'} onPress={()=>{selectHaptic(hapticsEnabled);if(match)openMatch();else navigate(!guest&&!hasInterests?'directory':'hub');}} style={({pressed})=>[s.feature,{opacity:pressed?0.78:1}]}>
      <View pointerEvents="none" style={s.featureGlow}/>
      <View style={s.between}><Text style={s.eyebrow}>{match?.is_live?'LIVE · PROVISIONAL':guest?'NEXT FIXTURE':'YOUR NEXT FIXTURE'}</Text><HubIcon name="arrow" color={BRAND.accent}/></View>
      {match?<><Text style={s.caption}>{match.competition||'Cycle Speedway fixture'}</Text>
      {matchNames.length===2?<MatchLine stacked={stacked} names={matchNames} logos={matchLogos}>
        <View style={stacked?s.teamRow:s.matchClock}>
          <Text style={s.time}>{time}</Text><Text style={[s.caption,{flexShrink:1,textAlign:'center'}]}>{day}</Text>
        </View>
      </MatchLine>:<View style={{paddingVertical:15}}><Text style={s.headline}>{match.title||'Upcoming fixture'}</Text><Text style={s.body}>{display.compact}</Text>{matchNames.length>0&&<Text style={s.caption}>{matchNames.join(' / ')}</Text>}</View>}
      {match.is_live&&!!match.result_summary&&<Text style={HUB_STYLES[mode].extra.scoreText}>{match.result_summary}</Text>}
      {match.venue&&<View style={[s.between,{justifyContent:'flex-start',gap:8,borderTopWidth:1,borderTopColor:BRAND.featureBorder,paddingTop:12}]}><HubIcon name="pin" color={BRAND.accent} size={18}/><Text style={[s.caption,{flex:1}]}>{match.venue}</Text></View>}</>:<View style={{paddingVertical:14}}><Text style={s.headline}>{guest?'The next race is on its way.':hasInterests?'No upcoming fixtures for you yet.':'Make the Hub yours.'}</Text><Text style={s.body}>{guest?'Browse the Match Centre for fixtures and results.':hasInterests?'Fixtures for your clubs and followed matches will appear here. Browse the Match Centre for all racing.':'Join a club, follow a club or follow an individual match to see your next fixture here.'}</Text></View>}
    </Pressable>
    <View style={s.shortcuts}>{SHORTCUTS.map(item=><Pressable accessibilityRole="button" key={item.key} onPress={()=>{selectHaptic(hapticsEnabled);navigate(item.key);}} style={({pressed})=>[s.shortcut,stacked&&{flexBasis:'100%'},{opacity:pressed?0.75:1}]}>
      <View style={s.shortIcon}><HubIcon name={item.icon} color={BRAND.accent} size={24}/></View><Text style={s.shortTitle}>{item.label}</Text>
    </Pressable>)}</View>
    <View style={s.between}><Text accessibilityRole="header" style={s.sectionHeading}>Latest news</Text><Pressable accessibilityRole="button" accessibilityLabel="View all news" onPress={()=>navigate('news')} style={{minHeight:minimumTouchTarget,justifyContent:'center',paddingHorizontal:6}}><Text style={s.action}>View all →</Text></Pressable></View>
    {latestNews.length?latestNews.map(post=><Pressable key={post.id} accessibilityRole="button" onPress={()=>navigate('news')} style={({pressed})=>[s.news,{opacity:pressed?0.75:1}]}><View style={s.shortIcon}><HubIcon name="news" color={BRAND.accent}/></View><View style={{flex:1}}><Text style={s.eyebrow}>{(post.category||'News').toUpperCase()}</Text><Text style={s.shortTitle}>{post.title}</Text><Text style={s.caption}>{post.created_at?new Date(post.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):''}</Text></View><HubIcon name="arrow" color={BRAND.muted} size={18}/></Pressable>):<View style={s.empty}><Text style={s.shortTitle}>{newsState==='error'?'News unavailable':newsState==='ready'?"You're up to date.":'Loading news…'}</Text><Text style={s.caption}>{newsState==='error'?'Open News to try again.':'New notices for your audience will appear here.'}</Text></View>}
    <Pressable accessibilityRole="button" onPress={()=>navigate('forums')} style={({pressed})=>[s.news,{opacity:pressed?0.75:1}]}><View style={s.shortIcon}><HubIcon name="chat" color={BRAND.accent}/></View><View style={{flex:1}}><Text style={s.shortTitle}>Join the conversation</Text><Text style={s.caption}>Discuss everything Cycle Speedway.</Text></View><HubIcon name="arrow" color={BRAND.muted}/></Pressable>
  </View>;
}
function dashboardStyles(BRAND){return StyleSheet.create({
  dashboard:{gap:14,paddingBottom:12},
  intro:{paddingVertical:4},
  eyebrow:{flexShrink:1,fontSize:11,fontWeight:'800',letterSpacing:1,color:BRAND.accent},
  heroTitle:{fontSize:31,fontWeight:'800',letterSpacing:-1.2,color:BRAND.white},
  body:{color:BRAND.muted,fontSize:14,lineHeight:20},
  caption:{color:BRAND.muted,fontSize:14,lineHeight:20},
  headline:{color:BRAND.white,fontWeight:'800',fontSize:22,letterSpacing:-0.5},
  feature:{backgroundColor:BRAND.feature,borderRadius:18,borderWidth:1,borderColor:BRAND.featureBorder,padding:19,gap:8,overflow:'hidden'},
  featureGlow:{position:'absolute',top:-85,right:-65,width:210,height:210,borderRadius:105,backgroundColor:'rgba(255,110,50,0.09)'},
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
  shortcut:{alignItems:'flex-start',flexBasis:'47%',flexGrow:1,minWidth:0,borderRadius:10,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,padding:15,gap:6},
  shortIcon:{width:36,height:36,borderRadius:10,backgroundColor:BRAND.orangeSoft,alignItems:'center',justifyContent:'center',marginBottom:3},
  shortTitle:{color:BRAND.white,fontSize:16,fontWeight:'700',letterSpacing:-0.2},
  sectionHeading:{flexShrink:1,color:BRAND.white,fontSize:22,fontWeight:'800',letterSpacing:-0.5},
  action:{color:BRAND.accent,fontWeight:'700',fontSize:14},
  news:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,borderRadius:10,padding:14},
  empty:{borderRadius:12,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,padding:18,gap:5},
  attention:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:11,padding:15,backgroundColor:BRAND.orangeSoft,borderWidth:1,borderColor:BRAND.featureBorder},
  dockOuter:{position:'absolute',left:12,right:12,paddingBottom:7,paddingTop:4,zIndex:10},
  dock:{borderRadius:20,borderWidth:1,borderColor:BRAND.dockBorder,padding:5,shadowColor:'#000',shadowOpacity:0.32,shadowOffset:{width:0,height:5},shadowRadius:14,elevation:8,backgroundColor:'transparent'},
  dockRow:{flexDirection:'row',alignItems:'stretch',position:'relative'},
  tab:{flex:1,minHeight:56,minWidth:0,alignItems:'center',justifyContent:'center',paddingHorizontal:1,paddingVertical:5},
  tabActive:{position:'absolute',left:0,top:0,bottom:0,borderRadius:15,backgroundColor:BRAND.dockSelection,borderWidth:1,borderColor:BRAND.dockSelectionBorder},
  tabLabel:{fontSize:12,fontWeight:'700',color:BRAND.muted,textAlign:'center'},
  clubNotificationDot:{width:8,height:8,borderRadius:4,backgroundColor:BRAND.red},
  dockNotificationDot:{position:'absolute',top:0,left:'50%',marginLeft:9},
});}

export function AuthBrand(){
  const {BRAND,mode}=useTheme();const {extra}=HUB_STYLES[mode];
  return <View style={extra.auth}>
    <View style={extra.authGlow} pointerEvents="none"/>
    <View style={extra.authBadge}><Image source={require('./assets/icon.png')} style={{width:84,height:84,borderRadius:23}} resizeMode="contain" accessibilityLabel="SevenThree Hub logo" accessibilityIgnoresInvertColors/></View>
    <Text accessibilityRole="header" style={extra.authTitle}>SevenThree <Text style={{color:BRAND.accent}}>HUB</Text></Text>
    <Text style={extra.authSub}>Your home for Cycle Speedway.</Text>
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
export function FixtureCard({viewerZone,match,names,logos=[],past=false,onOpen,onShare}){
  const {BRAND,mode}=useTheme();const {s,extra}=HUB_STYLES[mode];
  const timing=fixtureDisplay(match,viewerZone);
  const score=match.result_summary;
  const paired=names.length===2;
  const pairScore=paired&&/^\s*\d{1,4}\s*[-–:]\s*\d{1,4}\s*$/.test(score||'');
  const readable=timing.compact.replace(/^(\d{2})-(\d{2})-(\d{4})/,(_,d,m,y)=>Number(d)+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(m)-1]+' '+y);
  const {width,fontScale}=useWindowDimensions();
  const stacked=compactSportsLayout(width,fontScale);
  return <View style={[extra.fixture,match.is_live&&{borderColor:BRAND.green}]}>
    <View style={extra.fixtureTop}>
      <View style={{flex:1,gap:4}}>
        {match.is_live&&!score&&<Text style={extra.live}>Live · provisional</Text>}
        <Text style={extra.fixtureComp}>{(match.competition||'Cycle Speedway').toUpperCase()}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={'Share '+match.title} onPress={onShare} style={({pressed})=>[extra.share,{opacity:pressed?0.6:1}]}><Text style={{color:BRAND.accent,fontWeight:'700',fontSize:12}}>Share</Text></Pressable>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={[match.title,scoreCaption(match.is_live,score),score,timing.compact,match.venue].filter(Boolean).join(', ')} accessibilityHint="Opens match details" onPress={onOpen} style={({pressed})=>({opacity:pressed?0.7:1})}>
      <Text style={extra.fixtureTitle}>{match.title}</Text>
      {names.length===2 ? <MatchLine stacked={stacked} names={names} logos={logos}>
        <View style={{alignItems:'center',maxWidth:stacked?'100%':'40%',gap:4}}>
          <Text style={{fontWeight:'900',fontSize:pairScore?24:20,color:match.is_live?BRAND.green:BRAND.white,fontVariant:['tabular-nums'],textAlign:'center'}}>{pairScore?score:!score&&timing.time?timing.time:'v'}</Text>
          {pairScore&&<Text style={[extra.fixtureComp,{textAlign:'center'}]}>{scoreCaption(match.is_live,score)}</Text>}
        </View>
      </MatchLine> : names.length>0 ? <Text style={extra.meta}>{names.join(' / ')}</Text> : null}
      {!!score && !pairScore && <ScorePanel match={match}/>}
      <View style={{marginTop:8,gap:5}}>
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
  auth:{alignItems:'center',paddingHorizontal:12,paddingVertical:18,marginBottom:16,gap:10,overflow:'hidden',borderRadius:18,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border},
  authGlow:{position:'absolute',width:190,height:190,borderRadius:95,top:-90,right:-60,backgroundColor:'rgba(255,110,55,0.12)'},
  authBadge:{width:88,height:88,borderRadius:25,backgroundColor:'#191919',alignItems:'center',justifyContent:'center',marginBottom:4,overflow:'hidden'},
  authNumber:{fontSize:35,fontWeight:'900',fontStyle:'italic',color:BRAND.white,letterSpacing:-2},
  authTitle:{fontSize:27,fontWeight:'900',fontStyle:'italic',color:BRAND.white,letterSpacing:-0.7,textAlign:'center'},
  authSub:{color:BRAND.muted,fontSize:14,textAlign:'center'},
  month:{flexDirection:'row',alignItems:'center',gap:12,borderRadius:10,padding:12,backgroundColor:BRAND.surfaceElevated,borderWidth:1,borderColor:BRAND.border,marginBottom:8},
  monthIcon:{width:42,height:42,borderRadius:15,backgroundColor:BRAND.orangeSoft,alignItems:'center',justifyContent:'center'},
  monthTitle:{color:BRAND.white,fontSize:18,fontWeight:'800',letterSpacing:-0.3},
  meta:{color:BRAND.muted,fontSize:13,lineHeight:19},
  fixture:{backgroundColor:BRAND.surface,borderRadius:12,borderWidth:1,borderColor:BRAND.border,padding:16,marginBottom:10},
  fixtureFooter:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:10,borderTopWidth:1,borderTopColor:BRAND.border,marginTop:12,paddingTop:12},
  fixtureTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  fixtureComp:{color:BRAND.accent,fontSize:11,fontWeight:'800',letterSpacing:0.6},
  share:{minHeight:minimumTouchTarget,minWidth:minimumTouchTarget,paddingHorizontal:11,alignItems:'center',justifyContent:'center',backgroundColor:BRAND.surfaceElevated,borderRadius:12},
  fixtureTitle:{color:BRAND.white,fontWeight:'800',fontSize:20,marginTop:8,letterSpacing:-0.3},
  live:{color:BRAND.green,fontSize:11,fontWeight:'800'},
  score:{backgroundColor:BRAND.bg,borderRadius:15,padding:12,alignItems:'center',gap:4,marginTop:6},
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
      {[['light','Light'],['dark','Dark'],['system','System']].map(([key,label])=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:appearance===key}} onPress={()=>setAppearance(key)} style={({pressed})=>({flex:1,minHeight:minimumTouchTarget,justifyContent:'center',alignItems:'center',backgroundColor:appearance===key?BRAND.selected:'transparent',borderRadius:10,opacity:pressed?0.7:1,paddingHorizontal:3})}><Text style={{fontSize:13,fontWeight:'800',color:appearance===key?BRAND.white:BRAND.muted,textDecorationLine:appearance===key?'underline':'none'}}>{label}</Text></Pressable>)}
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
