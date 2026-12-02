import React,{useRef,useEffect} from 'react';
import {View,Text,StyleSheet,Pressable,Animated} from 'react-native';
import {BRAND} from './theme';

// A small, consistent line-icon set drawn with core React Native views.
// No extra native modules or fonts are needed in Expo Go.
export function HubIcon({name,color=BRAND.white,size=23}){
  const line=(x,y,w,angle=0,key='')=><View key={key||[x,y,w,angle].join(':')} style={{position:'absolute',left:x,top:y,width:w,height:1.8,backgroundColor:color,borderRadius:1,transform:[{rotate:angle+'deg'}]}}/>;
  const rect=(x,y,w,h,r=3,key='r')=><View key={key} style={{position:'absolute',left:x,top:y,width:w,height:h,borderWidth:1.7,borderColor:color,borderRadius:r}}/>;
  const dot=(x,y,d,key='d')=><View key={key} style={{position:'absolute',left:x,top:y,width:d,height:d,borderWidth:1.6,borderColor:color,borderRadius:d/2}}/>;
  let parts;
  switch(name){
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

const TABS=[{key:'home',label:'Home',icon:'home'},{key:'hub',label:'Matches',icon:'calendar'},{key:'news',label:'News',icon:'news'},{key:'my_clubs',label:'Clubs',icon:'clubs'},{key:'more',label:'More',icon:'menu'}];
export function BottomDock({active,navigate,openMore,reduceMotion}){
  const current=TABS.some(t=>t.key===active)?active:'more';
  return <View style={s.dockOuter}><View style={s.dock}>
    {TABS.map(t=><DockTab key={t.key} item={t} active={current===t.key} reduceMotion={reduceMotion} onPress={()=>t.key==='more'?openMore():navigate(t.key)}/>)}
  </View></View>;
}
function DockTab({item,active,onPress,reduceMotion}){
  const progress=useRef(new Animated.Value(active?1:0)).current;
  useEffect(()=>{if(reduceMotion){progress.setValue(active?1:0);return;}const a=Animated.timing(progress,{toValue:active?1:0,duration:180,useNativeDriver:true});a.start();return()=>a.stop();},[active,reduceMotion,progress]);
  return <Pressable accessibilityRole="tab" accessibilityLabel={item.label} accessibilityState={{selected:active}} onPress={onPress} style={({pressed})=>[s.tab,{opacity:pressed?0.72:1}]}>
    <Animated.View pointerEvents="none" style={[s.tabActive,{opacity:progress,transform:[{scale:progress.interpolate({inputRange:[0,1],outputRange:[0.94,1]})}]}]}/>
    <HubIcon name={item.icon} color={active?BRAND.accent:BRAND.muted} size={22}/>
    <Text style={[s.tabLabel,active&&{color:BRAND.accent}]}>{item.label}</Text>
  </Pressable>;
}
const SHORTCUTS=[{key:'standings',icon:'trophy',label:'Standings',sub:'League tables'},{key:'hub',icon:'calendar',label:'Fixtures',sub:'Upcoming racing'},{key:'my_clubs',icon:'clubs',label:'My Clubs',sub:'Your club hub'},{key:'marketplace',icon:'market',label:'Marketplace',sub:'Buy and sell'}];
function ClubMark({name,index}){
  const initials=(name||'Club').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  return <View style={s.team}><View style={[s.clubMark,index%2===1&&{backgroundColor:'#2D353D',borderColor:'#4E5C69'}]}><Text style={s.clubInitials}>{initials}</Text></View><Text style={s.teamName} numberOfLines={2}>{name}</Text></View>;
}
export function HomeDashboard({guest,name,match,matchNames,hasInterests,latestNews,updateCount,navigate,openMatch}){
  const date=match?.event_timestamp?new Date(match.event_timestamp):null;
  const dateValid=date&&Number.isFinite(date.getTime());
  const time=dateValid?date.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'TBC';
  const day=dateValid?date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'Date TBC';
  return <View style={s.dashboard}>
    <View style={s.intro}>
      <Text style={s.eyebrow}>YOUR CYCLE SPEEDWAY COMMUNITY</Text>
      <Text accessibilityRole="header" style={s.heroTitle}>{guest?'Welcome to the Hub.':name?'Welcome back, '+name.trim().split(/\s+/)[0]+'.':'Welcome back.'}</Text>
      <Text style={s.body}>Here's what's happening in the sport.</Text>
    </View>
    {updateCount>0&&<Pressable accessibilityRole="button" onPress={()=>navigate('hub')} style={({pressed})=>[s.attention,{opacity:pressed?0.7:1}]}><HubIcon name="alert" color={BRAND.accent}/><View style={{flex:1}}><Text style={s.shortTitle}>{updateCount} club update{updateCount===1?'':'s'}</Text><Text style={s.caption}>Announcements, approvals and availability</Text></View><HubIcon name="arrow" color={BRAND.accent}/></Pressable>}
    <Pressable accessibilityRole="button" accessibilityLabel={match?'Open next fixture: '+match.title:!guest&&!hasInterests?'Find clubs to follow':'Browse fixtures'} onPress={match?openMatch:()=>navigate(!guest&&!hasInterests?'directory':'hub')} style={({pressed})=>[s.feature,{opacity:pressed?0.78:1}]}>
      <View pointerEvents="none" style={s.featureGlow}/>
      <View style={s.between}><Text style={s.eyebrow}>{guest?'NEXT FIXTURE':'YOUR NEXT FIXTURE'}</Text><HubIcon name="arrow" color={BRAND.accent}/></View>
      {match?<><Text style={s.caption}>{match.competition||'Cycle Speedway fixture'}</Text>
      {matchNames.length===2?<View style={s.matchLine}><ClubMark name={matchNames[0]} index={0}/><View style={s.matchClock}><Text style={s.time}>{time}</Text><Text style={s.caption}>{day}</Text></View><ClubMark name={matchNames[1]} index={1}/></View>:<View style={{paddingVertical:15}}><Text style={s.headline}>{match.title||'Upcoming fixture'}</Text><Text style={s.body}>{day} · {time}</Text>{matchNames.length>0&&<Text style={s.caption}>{matchNames.join(' / ')}</Text>}</View>}
      {match.venue&&<View style={[s.between,{justifyContent:'flex-start',gap:8,borderTopWidth:1,borderTopColor:'#694537',paddingTop:12}]}><HubIcon name="pin" color={BRAND.accent} size={18}/><Text style={[s.caption,{flex:1}]}>{match.venue}</Text></View>}</>:<View style={{paddingVertical:14}}><Text style={s.headline}>{guest?'The next race is on its way.':hasInterests?'No upcoming fixtures for you yet.':'Make the Hub yours.'}</Text><Text style={s.body}>{guest?'Browse the Match Centre for fixtures and results.':hasInterests?'Fixtures for your clubs and followed matches will appear here. Browse the Match Centre for all racing.':'Join a club, follow a club or follow an individual match to see your next fixture here.'}</Text></View>}
    </Pressable>
    <View style={s.shortcuts}>{SHORTCUTS.map(item=><Pressable accessibilityRole="button" key={item.key} onPress={()=>navigate(item.key)} style={({pressed})=>[s.shortcut,{opacity:pressed?0.75:1}]}>
      <View style={s.shortIcon}><HubIcon name={item.icon} color={BRAND.accent} size={24}/></View><Text style={s.shortTitle}>{item.label}</Text><Text style={s.caption}>{item.sub}</Text>
    </Pressable>)}</View>
    <View style={s.between}><Text accessibilityRole="header" style={s.sectionHeading}>Latest news</Text><Pressable accessibilityRole="button" accessibilityLabel="View all news" onPress={()=>navigate('news')} style={{paddingVertical:8}}><Text style={s.action}>View all →</Text></Pressable></View>
    {latestNews.length?latestNews.map(post=><Pressable key={post.id} accessibilityRole="button" onPress={()=>navigate('news')} style={({pressed})=>[s.news,{opacity:pressed?0.75:1}]}><View style={s.shortIcon}><HubIcon name="news" color={BRAND.accent}/></View><View style={{flex:1}}><Text style={s.eyebrow}>{(post.category||'News').toUpperCase()}</Text><Text style={s.shortTitle}>{post.title}</Text><Text style={s.caption}>{post.created_at?new Date(post.created_at).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):''}</Text></View><HubIcon name="arrow" color={BRAND.muted} size={18}/></Pressable>):<View style={s.empty}><Text style={s.shortTitle}>You're up to date.</Text><Text style={s.caption}>New notices for your audience will appear here.</Text></View>}
    <Pressable accessibilityRole="button" onPress={()=>navigate('forums')} style={({pressed})=>[s.news,{opacity:pressed?0.75:1}]}><View style={s.shortIcon}><HubIcon name="chat" color={BRAND.accent}/></View><View style={{flex:1}}><Text style={s.shortTitle}>Join the conversation</Text><Text style={s.caption}>Discuss everything Cycle Speedway.</Text></View><HubIcon name="arrow" color={BRAND.muted}/></Pressable>
  </View>;
}
const s=StyleSheet.create({
  dashboard:{gap:14,paddingBottom:12},
  intro:{paddingTop:8,paddingBottom:8,gap:7},
  eyebrow:{fontSize:11,fontWeight:'800',letterSpacing:1,color:BRAND.accent},
  heroTitle:{fontSize:31,fontWeight:'800',letterSpacing:-1.2,color:BRAND.white},
  body:{color:BRAND.muted,fontSize:14,lineHeight:20},
  caption:{color:BRAND.muted,fontSize:12,lineHeight:17},
  headline:{color:BRAND.white,fontWeight:'800',fontSize:22,letterSpacing:-0.5},
  feature:{backgroundColor:'#261B18',borderRadius:27,borderWidth:1,borderColor:'#674539',padding:19,gap:8,overflow:'hidden'},
  featureGlow:{position:'absolute',top:-85,right:-65,width:210,height:210,borderRadius:105,backgroundColor:'rgba(255,110,50,0.09)'},
  between:{flexDirection:'row',alignItems:'center',justifyContent:'space-between'},
  matchLine:{flexDirection:'row',alignItems:'center',paddingVertical:16,gap:7},
  team:{flex:1,alignItems:'center',gap:8,minWidth:0},
  clubMark:{height:52,width:52,borderRadius:18,backgroundColor:'#46312A',borderWidth:1,borderColor:'#795246',alignItems:'center',justifyContent:'center'},
  clubInitials:{color:BRAND.white,fontSize:20,fontWeight:'900'},
  teamName:{color:BRAND.white,textAlign:'center',fontSize:13,fontWeight:'700'},
  matchClock:{flex:1,alignItems:'center',gap:4},
  time:{color:BRAND.white,fontSize:25,fontWeight:'800',fontVariant:['tabular-nums']},
  shortcuts:{flexDirection:'row',flexWrap:'wrap',gap:10},
  shortcut:{flexBasis:'47%',flexGrow:1,minWidth:0,borderRadius:23,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,padding:15,gap:6},
  shortIcon:{width:43,height:43,borderRadius:15,backgroundColor:BRAND.orangeSoft,alignItems:'center',justifyContent:'center',marginBottom:3},
  shortTitle:{color:BRAND.white,fontSize:16,fontWeight:'700',letterSpacing:-0.2},
  sectionHeading:{color:BRAND.white,fontSize:22,fontWeight:'800',letterSpacing:-0.5},
  action:{color:BRAND.accent,fontWeight:'700',fontSize:14},
  news:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,borderRadius:22,padding:14},
  empty:{borderRadius:22,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border,padding:18,gap:5},
  attention:{flexDirection:'row',alignItems:'center',gap:10,borderRadius:20,padding:15,backgroundColor:BRAND.orangeSoft,borderWidth:1,borderColor:'#674539'},
  dockOuter:{paddingHorizontal:12,paddingTop:6,paddingBottom:5,backgroundColor:BRAND.bg},
  dock:{flexDirection:'row',alignItems:'stretch',padding:5,borderRadius:29,backgroundColor:'rgba(48,48,54,0.97)',borderWidth:1,borderColor:'#55555C',shadowColor:'#000',shadowOpacity:0.28,shadowOffset:{width:0,height:4},shadowRadius:13,elevation:6},
  tab:{flex:1,minHeight:56,minWidth:0,alignItems:'center',justifyContent:'center',gap:4,paddingHorizontal:1,paddingVertical:5},
  tabActive:{...StyleSheet.absoluteFillObject,borderRadius:24,backgroundColor:'#55403A',borderWidth:1,borderColor:'#715348'},
  tabLabel:{fontSize:10,fontWeight:'700',color:BRAND.muted,textAlign:'center'},
});

export function AuthBrand(){
  return <View style={extra.auth}>
    <View style={extra.authGlow} pointerEvents="none"/>
    <View style={extra.authBadge}><Text style={extra.authNumber}>7<Text style={{color:BRAND.accent}}>-3</Text></Text></View>
    <Text accessibilityRole="header" style={extra.authTitle}>SevenThree <Text style={{color:BRAND.accent}}>HUB</Text></Text>
    <Text style={extra.authTag}>ONE SPORT. ONE COMMUNITY. ONE HUB.</Text>
    <Text style={extra.authSub}>Your home for Cycle Speedway.</Text>
  </View>;
}
export function MonthHeader({label,count,expanded,onPress,reduceMotion}){
  const v=useRef(new Animated.Value(expanded?1:0)).current;
  useEffect(()=>{if(reduceMotion){v.setValue(expanded?1:0);return;}const a=Animated.timing(v,{toValue:expanded?1:0,duration:180,useNativeDriver:true});a.start();return()=>a.stop();},[expanded,reduceMotion,v]);
  return <Pressable accessibilityRole="button" accessibilityState={{expanded}} accessibilityLabel={label+', '+count+' matches'} onPress={onPress} style={({pressed})=>[extra.month,{opacity:pressed?0.75:1}]}>
    <View style={extra.monthIcon}><HubIcon name="calendar" color={BRAND.accent}/></View>
    <View style={{flex:1}}><Text style={extra.monthTitle}>{label}</Text><Text style={extra.meta}>{count} {count===1?'match':'matches'}</Text></View>
    <Animated.View style={{transform:[{rotate:v.interpolate({inputRange:[0,1],outputRange:['0deg','90deg']})}]}}><HubIcon name="arrow" color={BRAND.muted} size={21}/></Animated.View>
  </Pressable>;
}
export function FixtureCard({match,names,past=false,onOpen,onShare}){
  const date=match.event_timestamp?new Date(match.event_timestamp):null;
  const valid=date&&Number.isFinite(date.getTime());
  const score=match.result_summary;
  const report=!!match.match_report||!!match.scoresheet_urls?.length;
  return <View style={[extra.fixture,match.is_live&&{borderColor:'#357A50'}]}>
    <View style={extra.fixtureTop}>
      <View style={{flex:1,gap:4}}>
        {match.is_live&&<Text style={extra.live}>● LIVE SCORE</Text>}
        <Text style={extra.fixtureComp}>{(match.competition||'Cycle Speedway').toUpperCase()}</Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={'Share '+match.title} onPress={onShare} style={({pressed})=>[extra.share,{opacity:pressed?0.6:1}]}><Text style={{color:BRAND.accent,fontWeight:'700',fontSize:12}}>Share</Text></Pressable>
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={'Open '+match.title} onPress={onOpen} style={({pressed})=>({opacity:pressed?0.7:1})}>
      <Text style={extra.fixtureTitle}>{match.title}</Text>
      {names.length===2?<View style={[s.matchLine,{paddingVertical:13}]}><ClubMark name={names[0]} index={0}/><View style={s.matchClock}><Text style={[s.time,{fontSize:19}]}>{score?'Result':past?'Past':valid?date.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'TBC'}</Text><Text style={[s.caption,{textAlign:'center'}]}>{valid?date.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'Date TBC'}</Text></View><ClubMark name={names[1]} index={1}/></View>:names.length>0?<Text style={extra.meta}>{names.join(' / ')}</Text>:null}
      {score&&<View style={extra.score}><Text style={extra.meta}>RESULT</Text><Text style={extra.scoreText}>{score}</Text></View>}
      <View style={{marginTop:8,gap:5}}>
        <Text style={extra.meta}>{match.event_date||'Date TBC'}</Text>
        {match.venue&&<View style={{flexDirection:'row',alignItems:'center',gap:5}}><HubIcon name="pin" size={16} color={BRAND.muted}/><Text style={[extra.meta,{flex:1}]}>{match.venue}</Text></View>}
      </View>
      <View style={[extra.fixtureTop,{borderTopWidth:1,borderTopColor:BRAND.border,marginTop:12,paddingTop:10}]}><Text style={extra.meta}>{match.match_report?'Match report':match.scoresheet_urls?.length?'Scoresheets':past?'Match details':'Fixture details'}</Text><Text style={{color:BRAND.accent,fontWeight:'700',fontSize:13}}>{report?'Open report':'View match'} →</Text></View>
    </Pressable>
  </View>;
}
const extra=StyleSheet.create({
  auth:{alignItems:'center',paddingVertical:26,marginBottom:22,gap:10,overflow:'hidden',borderRadius:30,backgroundColor:BRAND.surface,borderWidth:1,borderColor:BRAND.border},
  authGlow:{position:'absolute',width:190,height:190,borderRadius:95,top:-90,right:-60,backgroundColor:'rgba(255,110,55,0.12)'},
  authBadge:{width:82,height:82,borderRadius:25,backgroundColor:BRAND.bg,borderWidth:1,borderColor:'#694537',alignItems:'center',justifyContent:'center',marginBottom:4},
  authNumber:{fontSize:35,fontWeight:'900',fontStyle:'italic',color:BRAND.white,letterSpacing:-2},
  authTitle:{fontSize:27,fontWeight:'900',fontStyle:'italic',color:BRAND.white,letterSpacing:-0.7,textAlign:'center'},
  authTag:{color:BRAND.accent,fontSize:10,fontWeight:'800',letterSpacing:0.8,textAlign:'center'},
  authSub:{color:BRAND.muted,fontSize:14,textAlign:'center'},
  month:{flexDirection:'row',alignItems:'center',gap:12,borderRadius:21,padding:14,backgroundColor:BRAND.surfaceElevated,borderWidth:1,borderColor:BRAND.border,marginBottom:8},
  monthIcon:{width:42,height:42,borderRadius:15,backgroundColor:BRAND.orangeSoft,alignItems:'center',justifyContent:'center'},
  monthTitle:{color:BRAND.white,fontSize:18,fontWeight:'800',letterSpacing:-0.3},
  meta:{color:BRAND.muted,fontSize:12,lineHeight:18},
  fixture:{backgroundColor:BRAND.surface,borderRadius:23,borderWidth:1,borderColor:BRAND.border,padding:16,marginBottom:10},
  fixtureTop:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  fixtureComp:{color:BRAND.accent,fontSize:11,fontWeight:'800',letterSpacing:0.6},
  share:{minHeight:36,paddingHorizontal:11,alignItems:'center',justifyContent:'center',backgroundColor:BRAND.surfaceElevated,borderRadius:12},
  fixtureTitle:{color:BRAND.white,fontWeight:'800',fontSize:18,marginTop:8,letterSpacing:-0.3},
  live:{color:BRAND.green,fontSize:11,fontWeight:'800'},
  score:{backgroundColor:BRAND.bg,borderRadius:15,padding:12,alignItems:'center',gap:4,marginTop:6},
  scoreText:{color:BRAND.white,fontSize:21,fontWeight:'800',textAlign:'center'},
});
