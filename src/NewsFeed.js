import React,{useState} from 'react';
import {Pressable,View,Text,ScrollView,useWindowDimensions} from 'react-native';
import {useTheme} from '../theme';
import {NewsArt} from './NewsArt';
import {categories,newsExcerpt} from './newsDisplay.mjs';

const row={flexDirection:'row',alignItems:'center',gap:10};
function Meta({post,date}){
  const {BRAND:b,styles:s}=useTheme();
  const urgent=post.category==='Cancellations';
  return <View style={{gap:4}}>
    <View style={[row,{flexWrap:'wrap',rowGap:3}]}>
      <Text style={[s.cardTag,{marginBottom:0,color:urgent?b.red:b.accent,letterSpacing:1.2}]}>{(post.category||'General').toUpperCase()}</Text>
      {!!date&&<Text style={{color:b.muted,fontWeight:'600',fontSize:12}}>{date}</Text>}
    </View>
    {!!post.audience_type&&post.audience_type!=='public'&&<Text style={s.cardSub}>Restricted notice · {post.audience_type}</Text>}
  </View>;
}

export function NewsItem({post,date,lead=false,remove,onOpen}){
  const {styles:s,BRAND:b}=useTheme();
  const [expanded,setExpanded]=useState(false);
  const {width,fontScale}=useWindowDimensions();
  const home=!!onOpen;
  const urgent=post.category==='Cancellations';
  const vertical=width/fontScale<305;
  const excerpt=newsExcerpt(post);
  const large=lead&&!home&&!urgent;
  const headline=<View style={{flexShrink:1,gap:7,flexGrow:1}}>
    <Meta post={post} date={date}/>
    <Text accessibilityRole="header" style={[s.cardTitle,{fontSize:home?17:large?27:20,lineHeight:home?21:large?31:24,letterSpacing:large?-0.85:-0.35}]}>{post.title}</Text>
  </View>;
  if(home)return <Pressable accessibilityRole="button" onPress={onOpen} style={({pressed})=>[row,{opacity:pressed?0.65:1,paddingVertical:8},vertical&&{flexDirection:'column',alignItems:'flex-start'}]}>
    <NewsArt small category={post.category}/>{headline}
  </Pressable>;
  return <View style={large?{backgroundColor:b.surface,overflow:'hidden',borderRadius:18,marginBottom:10}:
    urgent?{backgroundColor:b.redSoft,borderLeftWidth:4,borderColor:b.red,borderRadius:13,marginBottom:10,marginTop:3}:
    {borderBottomWidth:1,borderColor:b.border}}>
    {large&&<NewsArt category={post.category}/>}
    <View style={{paddingHorizontal:large||urgent?16:0,paddingVertical:16,gap:10}}>
      <View style={vertical||large?{gap:10}:[row,{alignItems:'flex-start'}]}>
        {!large&&<NewsArt small category={post.category}/>}
        {headline}
      </View>
      <Text selectable style={[s.postBody,{color:urgent||expanded?b.white:b.muted}]}>{!expanded&&excerpt?excerpt:post.body}</Text>
      {(!!excerpt||!!remove)&&<View style={[row,{flexWrap:'wrap'}]}>
        {!!excerpt&&<Pressable accessibilityRole="button" accessibilityState={{expanded}} onPress={()=>setExpanded(v=>!v)}
          style={{minHeight:46,justifyContent:'center'}}>
          <Text style={s.backBtnText}>{expanded?'Show less ↑':'Read full story ↓'}</Text>
        </Pressable>}
        {!!remove&&<Pressable accessibilityRole="button" accessibilityLabel={'Delete '+post.title} onPress={remove}
          style={{marginLeft:'auto',minHeight:46,justifyContent:'center'}}><Text style={s.cardSub}>Delete</Text></Pressable>}
      </View>}
    </View>
  </View>;
}

export function NewsFeed({posts,formatDate,canDelete,onDelete}){
  const {BRAND:b,styles:s}=useTheme();
  const [filter,setFilter]=useState('All');
  const visible=filter==='All'?posts:posts.filter(post=>post.category===filter);
  return <>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:12}} contentContainerStyle={{gap:15}}>
      {['All','Cancellations',...categories.filter(name=>name!=='Cancellations')].map(category=>{
        const selected=filter===category;
        return <Pressable key={category} accessibilityRole="button" accessibilityState={{selected}} onPress={()=>setFilter(category)}
          style={{justifyContent:'center',minHeight:46,borderBottomWidth:3,borderColor:selected?b.primary:'transparent'}}>
          <Text style={{fontSize:15,color:selected?b.white:b.muted,fontWeight:selected?'900':'600'}}>{category}</Text>
        </Pressable>;
      })}
    </ScrollView>
    {!visible.length&&<View style={s.card}><Text style={s.cardTitle}>No matching notices</Text>
      <Pressable accessibilityRole="button" onPress={()=>setFilter('All')} style={{minHeight:48,justifyContent:'center'}}>
        <Text style={s.backBtnText}>Show all news</Text>
      </Pressable></View>}
    {visible.map((post,index)=><NewsItem key={post.id} post={post} date={formatDate(post.created_at)}
      lead={index===0} remove={canDelete(post)?()=>onDelete(post):undefined}/>)}
  </>;
}

export function NewsComposer({children,busy}){
  const {styles:s}=useTheme();
  const [open,setOpen]=useState(false);
  return <>
    <Pressable accessibilityRole="button" disabled={busy} accessibilityState={{expanded:open}} onPress={()=>setOpen(!open)}
      style={{minHeight:46,justifyContent:'center'}}><Text style={s.backBtnText}>{open?'Hide editor':'＋ Post news'}</Text></Pressable>
    {open&&children}
  </>;
}
