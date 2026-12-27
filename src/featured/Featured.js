import TouchableOpacity from '../Action';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, AppState, Image, Linking, Text,  View } from 'react-native';
import { useTheme } from '../../theme';
import { supabase } from '../../supabase';
import { websiteUrl } from '../resources/links.mjs';
import { canEmbed, photoPath, sourceUrl, videoSource } from './model.mjs';
import Player from './Player';

export const bucket = 'featured-media';

export function Action({ children, onPress, primary, disabled, accessibilityLabel }) {
  const { styles } = useTheme();
  return (
    <TouchableOpacity accessibilityRole="button" accessibilityLabel={accessibilityLabel} accessibilityState={{ disabled:!!disabled }}
      onPress={onPress} disabled={disabled} style={[primary ? styles.smallOrangeBtn : styles.chip, { minHeight:48, justifyContent:'center', opacity:disabled ? 0.5 : 1 }]}>
      <Text style={primary ? styles.smallOrangeBtnText : styles.chipText}>{children}</Text>
    </TouchableOpacity>
  );
}

export function useFeaturedPhotos(paths) {
  const key = [...new Set(paths.filter(path => photoPath.test(path || '')))].sort().join(',');
  const [urls, setUrls] = useState({});
  useEffect(() => {
    if (!key) return;
    let active = true;
    async function sign() {
      const { data } = await supabase.storage.from(bucket).createSignedUrls(key.split(','), 120);
      if (active) setUrls(Object.fromEntries((data || []).filter(item => item.signedUrl).map(item => [item.path,item.signedUrl])));
    }
    void sign();
    const timer = setInterval(sign, 90000);
    return () => { active=false; clearInterval(timer); };
  }, [key]);
  return urls;
}

export function FeaturedDetail({ post, settings, urls, onRelated, preview = false }) {
  const { styles, BRAND } = useTheme();
  const [playerOpen, setPlayerOpen] = useState(false);
  const [linkError, setLinkError] = useState(false);
  const external = sourceUrl(post.format, post.source_url);
  const video = videoSource(post.format, post.source_url);
  const provider = post.format === 'youtube' ? 'YouTube' : 'Instagram';
  const embed = !preview && post.format === 'youtube' && canEmbed(post,settings);
  async function open(url) {
    try {
      setLinkError(false);
      await Linking.openURL(url);
    } catch {
      setLinkError(true);
    }
  }
  return (
    <View style={{ gap:12, paddingBottom:12 }}>
      <Text style={styles.cardTag}>{preview ? 'EDITOR PREVIEW' : post.format === 'article' ? 'SEVENTHREE HUB EDITORIAL' : 'FROM THE COMMUNITY'}</Text>
      <Text accessibilityRole="header" style={[styles.sectionTitle,{fontSize:34,lineHeight:37,marginBottom:0}]}>{post.title}</Text>
      {!!post.description && <Text style={styles.postBody}>{post.description}</Text>}
      {!!post.attribution && <Text style={styles.byline}>{post.attribution}</Text>}
      {!!urls[post.cover_path] && <Image source={{ uri:urls[post.cover_path] }} accessible accessibilityLabel={post.cover_alt}
        resizeMode="cover" style={{ width:'100%', aspectRatio:16/9, borderRadius:18, backgroundColor:BRAND.surfaceElevated }} />}
      {embed && <View style={styles.card}>
        {!playerOpen ? <>
          <Text style={styles.cardSub}>Playing this video connects to {provider}. Its privacy settings and ads may apply.</Text>
          <Action primary onPress={() => setPlayerOpen(true)}>Load {provider} player</Action>
        </> : <>
          <View style={{ width:'100%',maxWidth:video?.portrait ? 360 : 840,alignSelf:'center',aspectRatio:video?.portrait ? 9/16 : 16/9,minHeight:200,backgroundColor:'#111' }}>
            <Player post={post} />
          </View>
          <Action onPress={() => setPlayerOpen(false)}>Close player</Action>
        </>}
      </View>}
      {external && <Action primary={!embed} onPress={() => open(external)}>
        {video ? 'Open on ' + provider : 'Open original source'}
      </Action>}
      {linkError && <Text accessibilityRole="alert" style={styles.cardSub}>The link could not be opened on this device.</Text>}
      {post.format === 'article' && (post.article || []).map((block,i) => {
        if (block.type === 'heading') return <Text key={i} accessibilityRole="header" style={[styles.cardTitle,{marginTop:8}]}>{block.text}</Text>;
        if (block.type === 'paragraph') return <Text key={i} style={[styles.postBody,{lineHeight:25}]}>{block.text}</Text>;
        if (block.type === 'link') {
          const link = websiteUrl(block.url);
          return link && <Action key={i} onPress={() => open(link)}>{block.text}</Action>;
        }
        if (block.type === 'photo' && urls[block.path]) return <Image key={i} source={{ uri:urls[block.path] }}
          resizeMode="contain" accessible accessibilityLabel={block.text} style={{width:'100%',height:240,borderRadius:12,backgroundColor:BRAND.surfaceElevated}} />;
        return null;
      })}
      {onRelated && [
        ['club',post.club_id,post.club_name],['match',post.match_id,post.match_name],['league',post.league_id,post.league_name],
      ].filter(([,id,name]) => id && name).map(([kind,id,name]) => (
        <Action key={kind} onPress={() => onRelated(kind,id)}>{name} →</Action>
      ))}
    </View>
  );
}

function Cover({ post, urls, headline }) {
  const { styles, BRAND } = useTheme();
  return urls[post.cover_path] ? (
    <Image source={{uri:urls[post.cover_path]}} accessible accessibilityLabel={post.cover_alt}
      style={{width:'100%',aspectRatio:headline ? 16/9 : 2.15,borderRadius:12,backgroundColor:BRAND.bg}} />
  ) : (
    <View style={{height:headline ? 96 : 4,justifyContent:'center',paddingHorizontal:16,borderRadius:12,
      borderLeftWidth:headline ? 5 : 0,borderLeftColor:BRAND.orange,backgroundColor:headline ? BRAND.bg : BRAND.orange}} accessible={false}>
      {headline && <Text style={[styles.headerLogo,{fontSize:25,color:BRAND.orange}]}>SevenThree Hub</Text>}
    </View>
  );
}

export function Featured({ canManage, onManage, onEdit, onRelated, scrollTop, refreshKey }) {
  const { styles, BRAND } = useTheme();
  const [page,setPage] = useState(null);
  const [selection,setSelection] = useState(null);
  const [detail,setDetail] = useState(undefined);
  const [detailSettings,setDetailSettings] = useState(null);
  const [error,setError] = useState(false);
  const [revision,setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    let generation = 0;
    function load() {
      const current = ++generation;
      void supabase.rpc('featured_page', selection ? { post_id:selection } : {}).then(({ data, error: failure }) => {
        if (!active || generation !== current) return;
        setError(!!failure);
        if (selection) {
          setDetail(data?.posts?.[0] || null);
          setDetailSettings(data?.settings || null);
        } else {
          setPage(data || null);
        }
      });
    }
    load();
    const timer = setInterval(() => { if (AppState.currentState !== 'background') load(); }, 45000);
    const focus = AppState.addEventListener('change', state => { if (state === 'active') load(); });
    return () => { active = false; clearInterval(timer); focus.remove(); };
  }, [selection,refreshKey,revision]);

  function archive(post) {
    Alert.alert('Archive this feature?',post.title,[
      {text:'Cancel',style:'cancel'},
      {text:'Archive',style:'destructive',onPress:async()=>{
        const current=await supabase.from('featured_posts').select('updated_at').eq('id',post.id).maybeSingle();
        if (!current.data) return Alert.alert('Could not archive','The feature is unavailable or editorial access has changed.');
        const {data,error}=await supabase.from('featured_posts').update({status:'archived'})
          .eq('id',post.id).eq('updated_at',current.data.updated_at).select('id').maybeSingle();
        if (error || !data) return Alert.alert('Could not archive','Reload the feature and try again.');
        setSelection(null);setDetail(undefined);setRevision(value=>value+1);
      }},
    ]);
  }

  function editorialActions(post) {
    return canManage && <View style={[styles.rolePickRow,{marginTop:8}]}>
      <Action onPress={()=>onEdit(post.id)}>Edit</Action>
      <Action onPress={()=>archive(post)}>Archive</Action>
    </View>;
  }
  const posts = page?.posts || [];
  const urls = useFeaturedPhotos(selection ? [detail?.cover_path,...(detail?.article || []).map(block => block.path)] : posts.map(post => post.cover_path));
  if (selection) return <>
    <Action onPress={() => { setSelection(null); setDetail(undefined); scrollTop(); }}>← Back to Featured</Action>
    {detail?.id===selection && editorialActions(detail)}
    {error ? <Text accessibilityRole="alert" style={styles.cardSub}>Featured is unavailable. Return to the list and try again.</Text>
      : detail?.id === selection ? <FeaturedDetail key={JSON.stringify([detail.id,detail.source_url,detailSettings?.youtube_enabled,detailSettings?.instagram_enabled])} post={detail} settings={detailSettings} urls={urls} onRelated={onRelated} />
      : <Text accessibilityLiveRegion="polite" style={styles.cardSub}>{detail === undefined ? 'Loading feature…' : 'This feature is no longer available.'}</Text>}
  </>;

  return (
    <View style={{ gap:14, width:'100%',maxWidth:780,alignSelf:'center' }}>
      <View style={[styles.rowBetween,{alignItems:'center',flexWrap:'wrap'}]}>
        <Text accessibilityRole="header" style={[styles.sectionTitle,{fontSize:30,lineHeight:36,marginBottom:0}]}>Featured</Text>
        {canManage && <Action onPress={onManage}>Manage Featured Content</Action>}
      </View>
      {error && <Text accessibilityRole="alert" style={styles.cardSub}>Featured is unavailable right now.</Text>}
      {!error && !page && <ActivityIndicator color={BRAND.orange} accessibilityLabel="Loading Featured" />}
      {page && !posts.length && <Text style={styles.cardSub}>There are no features to read right now.</Text>}
      {posts.map((post,i) => (
        <View key={post.id}><TouchableOpacity activeOpacity={0.85} accessibilityRole="button" accessibilityLabel={['Open '+post.title,post.attribution,post.description].filter(Boolean).join(', ')}
          style={[styles.card,i===0&&styles.featureCard,{marginBottom:0,gap:11}]} onPress={() => { setSelection(post.id); setError(false); scrollTop(); }}>
          <Cover post={post} urls={urls} headline={i===0} />
          {i===0 && <Text style={styles.cardTag}>HEADLINE FEATURE</Text>}
          <Text accessibilityRole="header" style={[styles.cardTitle,i===0 && {fontSize:27,lineHeight:32,letterSpacing:-0.65}]}>{post.title}</Text>
          <Text style={styles.postBody}>{post.description}</Text>
          <Text style={styles.byline}>{post.attribution}</Text>
        </TouchableOpacity>{editorialActions(post)}</View>
      ))}
    </View>
  );
}
