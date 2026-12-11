import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Switch, Text, TextInput, View } from 'react-native';
import { CalendarTimeField } from '../CalendarField';
import { dateTimeLabel } from '../displayDates.mjs';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { useTheme } from '../../theme';
import { supabase } from '../../supabase';
import { articleText, categories, editorialValues, formats, publicationDate, publicationLabel, videoSource } from './model.mjs';
import { Action, bucket, FeaturedDetail, useFeaturedPhotos } from './Featured';

const emptyForm = {
  title:'',description:'',attribution:'',format:'article',category:'interviews',source_url:'',
  body:'',display_order:'10',cover_path:null,cover_alt:'',club_id:null,match_id:null,league_id:null,
  is_headline:false,status:'draft',reviewed:false,publish_at:'',expires_at:'',
};

function Field({ label, value, onChangeText, maxLength, multiline, hint, numeric }) {
  const { styles, BRAND, mode } = useTheme();
  return (
    <View style={{gap:4}}>
      <Text style={styles.label}>{label}</Text>
      {hint && <Text style={styles.cardSub}>{hint}</Text>}
      <TextInput accessibilityLabel={label} value={value || ''} onChangeText={onChangeText} maxLength={maxLength}
        multiline={multiline} keyboardType={numeric ? 'number-pad' : 'default'} keyboardAppearance={mode}
        autoCapitalize={numeric ? 'none' : 'sentences'} selectionColor={BRAND.orange}
        style={[styles.input,multiline && {minHeight:115,textAlignVertical:'top'}]} />
    </View>
  );
}

function Toggle({ label,value,onValueChange }) {
  const { styles } = useTheme();
  return <View style={[styles.rowBetween,{gap:12}]}>
    <Text style={[styles.cardSub,{flex:1}]}>{label}</Text>
    <Switch accessibilityLabel={label} value={!!value} onValueChange={onValueChange} />
  </View>;
}

async function uploadCoverBytes(bytes) {
  if (!bytes.byteLength || bytes.byteLength > 5 * 1024 * 1024) throw new Error('Choose a photo smaller than 5 MB.');
  const name = Date.now().toString(16) + '-' + Array.from({length:3},() => Math.random().toString(16).slice(2)).join('') + '.jpeg';
  const { error } = await supabase.storage.from(bucket).upload(name,bytes,{contentType:'image/jpeg',upsert:false});
  if (error) throw new Error('Could not upload the photo. Check that you still have editing access.');
  return name;
}

async function uploadPhoto() {
  const choice = await ImagePicker.launchImageLibraryAsync({ mediaTypes:['images'], quality:0.9, exif:false });
  if (choice.canceled) return null;
  const image = choice.assets[0];
  const landscape = image.width >= image.height;
  const size = Math.min(1600,landscape ? image.width : image.height);
  const result = await manipulateAsync(image.uri,[{resize:landscape ? {width:size} : {height:size}}],
    {format:SaveFormat.JPEG,compress:0.85});
  return uploadCoverBytes(await (await fetch(result.uri)).arrayBuffer());
}

async function approvedYouTubeCover(url) {
  const video=videoSource('youtube',url);
  if (!video) return null;
  const metadata=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(video.url),{credentials:'omit'});
  if (!metadata.ok) return null;
  const data=await metadata.json();
  const address=typeof data.thumbnail_url==='string' ? data.thumbnail_url : '';
  if (!/^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/[A-Za-z0-9_-]{11}\/[A-Za-z0-9_-]+\.jpg$/.test(address) ||
    !address.includes('/'+video.id+'/')) return null;
  const image=await fetch(address,{credentials:'omit'});
  if (!image.ok || image.headers.get('content-type')?.split(';')[0]!=='image/jpeg') return null;
  const bytes=await image.arrayBuffer();
  const header=new Uint8Array(bytes,0,Math.min(3,bytes.byteLength));
  if (header[0]!==255 || header[1]!==216 || header[2]!==255) return null;
  return uploadCoverBytes(bytes);
}

export default function FeaturedEditor({ isAdmin, Picker, clubs, matches, leagues, onBack, scrollTop, editPostId }) {
  const { styles, BRAND } = useTheme();
  const [allowed,setAllowed] = useState(null);
  const [posts,setPosts] = useState([]);
  const [settings,setSettings] = useState(null);
  const [form,setForm] = useState(null);
  const [thumbnailApproved,setThumbnailApproved] = useState(false);
  const [schedule,setSchedule] = useState(false);
  const [preview,setPreview] = useState(null);
  const [photoCaption,setPhotoCaption] = useState('');
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState('');
  const inFlight = useRef(false);
  const savedPhoto = useFeaturedPhotos(preview ? [preview.cover_path,...preview.article.map(block => block.path)] : []);

  useEffect(() => {
    let active = true;
    async function refresh() {
      const { data, error } = await supabase.rpc('has_permission',{p_perm:'manage_featured_content'});
      if (!active) return;
      if (error) {
        setAllowed(null);
        setMessage('Editorial access could not be checked. Return to Featured and try again.');
        return;
      }
      setAllowed(data === true);
      if (data !== true) {
        setForm(null);
        setPreview(null);
        setPosts([]);
        setSettings(null);
        return;
      }
      const loaded = await Promise.all([
        supabase.from('featured_posts').select('id,title,status,publish_at,expires_at,is_headline,display_order,category,format').order('display_order').order('created_at'),
        isAdmin ? supabase.from('featured_settings').select('enabled,youtube_enabled,instagram_enabled').eq('id',true).single() : null,
      ]);
      if (!active) return;
      if (loaded[0].error || loaded[1]?.error) setMessage('The editorial workspace could not be refreshed.');
      else {
        setPosts(loaded[0].data);
        setSettings(loaded[1]?.data || null);
      }
    }
    void refresh();
    const timer = setInterval(refresh,30000);
    return () => { active=false; clearInterval(timer); };
  }, [isAdmin]);

  function update(field,value) {
    setForm(current => {
      if (!current) return current;
      const contentFields = ['title','description','attribution','source_url','format','cover_path','cover_alt','body'];
      const reviewed = contentFields.includes(field) && value !== current[field] ? false : current.reviewed;
      return { ...current,reviewed,[field]:value };
    });
  }

  async function run(operation) {
    if (inFlight.current || !allowed) return;
    inFlight.current = true;
    setBusy(true);
    setMessage('');
    try {
      await operation();
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function start(post) {
    setMessage('');
    setSchedule(false);setThumbnailApproved(false);
    setPhotoCaption('');
    setForm(post ? {...post,body:articleText(post.article),display_order:String(post.display_order),
      publish_at:post.publish_at ? new Date(post.publish_at).toISOString() : '',
      expires_at:post.expires_at ? new Date(post.expires_at).toISOString() : ''} : {...emptyForm});
    scrollTop();
  }

  async function edit(id) {
    await run(async () => {
      const { data,error } = await supabase.from('featured_posts').select('*').eq('id',id).single();
      if (error) throw new Error('That post could not be opened. Check your editorial access.');
      start(data);
    });
  }

  useEffect(() => { if (editPostId && allowed) void edit(editPostId); }, [editPostId,allowed]);

  async function save(status, type) {
    await run(async () => {
      const now = Date.now();
      if (type === 'schedule' && Date.parse(publicationDate(form.publish_at,'Publication') || '') <= now) {
        throw new Error('Enter a future publication date to schedule this post.');
      }
      if (type === 'schedule' && !form.publish_at) throw new Error('Enter a future publication date to schedule this post.');
      const values = editorialValues(form,status,now,type === 'immediate');
      if (type === 'immediate') values.publish_at='now';
      let thumbnailUnavailable=false;
      if (status==='published' && !form.cover_path && thumbnailApproved && form.format==='youtube') {
        try { values.cover_path=await approvedYouTubeCover(form.source_url); }
        catch { values.cover_path=null; }
        thumbnailUnavailable=!values.cover_path;
      }
      const query = form.id
        ? supabase.from('featured_posts').update(values).eq('id',form.id).eq('updated_at',form.updated_at)
        : supabase.from('featured_posts').insert(values);
      const { data,error } = await query.select().maybeSingle();
      if (error || !data) throw new Error('The post could not be saved. Check your access, or reopen the post if another editor changed it.');
      setPosts(current => [...current.filter(item => item.id !== data.id),data].sort((a,b) => a.display_order-b.display_order));
      start(data);
      setMessage(publicationLabel(data) + ' · Changes saved' + (thumbnailUnavailable ? ' · YouTube thumbnail unavailable' : ''));
    });
  }

  function showPreview() {
    try {
      setPreview(editorialValues(form,'draft',Date.now()));
      setMessage('');
      scrollTop();
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function addPhoto(asCover) {
    await run(async () => {
      if (!asCover && /[\]\n]/.test(photoCaption)) {
        throw new Error('Use one line for the optional photo description.');
      }
      const path = await uploadPhoto();
      if (!path) return;
      if (asCover) update('cover_path',path);
      else {
        setForm(current => ({...current,reviewed:false,body:[current.body.trim(),'![' + photoCaption.trim() + '](' + path + ')'].filter(Boolean).join('\n\n')}));
        setPhotoCaption('');
      }
    });
  }

  async function fillYouTubeMetadata() {
    await run(async () => {
      const video = videoSource('youtube',form.source_url);
      if (!video) throw new Error('Enter a supported YouTube link first.');
      const response = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(video.url),{credentials:'omit'});
      if (!response.ok) throw new Error('YouTube metadata is unavailable. You can fill in the details.');
      const data = await response.json();
      setForm(current => ({...current,reviewed:false,
        title:current.title || (typeof data.title === 'string' ? data.title.slice(0,140) : ''),
        attribution:current.attribution || (typeof data.author_name === 'string' ? data.author_name.slice(0,160) : ''),
      }));
    });
  }

  async function changeSetting(field,value) {
    await run(async () => {
      const { data,error } = await supabase.from('featured_settings').update({[field]:value})
        .eq('id',true).select('enabled,youtube_enabled,instagram_enabled').single();
      if (error) throw new Error('Only a Global Admin can change Featured settings.');
      setSettings(data);
    });
  }

  const info = !!message && <Text accessibilityLiveRegion="polite" style={styles.postBody}>{message}</Text>;
  return (
    <View style={{gap:14,maxWidth:760,width:'100%',alignSelf:'center'}}>
      <Action onPress={preview ? () => { setPreview(null); scrollTop(); }
        : form ? () => { setForm(null); setMessage(''); scrollTop(); } : onBack}>
        {preview ? '← Back to editor' : form ? '← Back to posts' : '← Back to Featured'}
      </Action>
      {allowed !== true ? <>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Manage Featured Content</Text>
        {allowed === false ? <Text style={styles.cardSub}>You do not have Featured editing access.</Text>
          : !message && <ActivityIndicator color={BRAND.orange} accessibilityLabel="Checking editing access" />}
        {info}
      </> : preview ? (
        <FeaturedDetail post={preview} urls={savedPhoto} preview />
      ) : form ? <>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{form.id ? 'Edit post' : 'Create a post'}</Text>
        {form.id && <Text style={styles.cardTag}>{publicationLabel(form)}</Text>}
        <Field label="Title" value={form.title} onChangeText={value => update('title',value)} maxLength={140} />
        <Field label="Short description" value={form.description} onChangeText={value => update('description',value)} maxLength={400} multiline />
        <Field label="Creator or author" value={form.attribution} onChangeText={value => update('attribution',value)} maxLength={160} />
        <Picker label="Format" options={formats.map(([id,label]) => ({id,label}))} selected={form.format} onSelect={value => update('format',value)} />
        <Picker label="Internal category" options={categories.map(([id,label]) => ({id,label}))} selected={form.category} onSelect={value => update('category',value)} />
        <Field label="Original source URL" value={form.source_url} onChangeText={value => update('source_url',value)} maxLength={2048} />
        {form.format==='youtube' && <Action disabled={busy} onPress={fillYouTubeMetadata}>Fill title and creator from YouTube</Action>}
        <View style={[styles.card,{gap:8}]}>
          <Text style={styles.cardTitle}>Cover photo</Text>
          <Action disabled={busy} onPress={() => addPhoto(true)}>{form.cover_path ? 'Replace cover photo' : 'Upload cover photo'}</Action>
          {form.format==='youtube' && !form.cover_path && <Toggle label="Use the YouTube thumbnail. I have permission to display it."
            value={thumbnailApproved} onValueChange={setThumbnailApproved}/>}
          {!!form.cover_path && <Action onPress={() => update('cover_path',null)}>Remove cover photo</Action>}
          <Field label="Cover image description" value={form.cover_alt} onChangeText={value => update('cover_alt',value)} maxLength={180} />
        </View>
        {form.format==='article' && <View style={[styles.card,{gap:10}]}>
          <Text style={styles.cardTitle}>Article</Text>
          <Field label="Article body" value={form.body} onChangeText={value => update('body',value)} multiline maxLength={59000}
            hint="Leave a blank line between paragraphs. Start a heading with ##. Add a standalone link as [Link text](https://example.org)." />
          <Field label="Photo description" value={photoCaption} onChangeText={setPhotoCaption} maxLength={180} />
          <Action disabled={busy} onPress={() => addPhoto(false)}>Add a photo to the article</Action>
        </View>}
        {[
          ['Associated club','club_id',clubs.map(club => ({id:club.id,label:club.name}))],
          ['Associated fixture or result','match_id',matches.map(match => ({id:match.id,label:match.title}))],
          ['Associated competition','league_id',leagues.map(league => ({id:league.id,label:league.name}))],
        ].map(([label,key,options]) => <Picker key={key} label={label} options={[{id:'',label:'None'},...options]}
          selected={form[key] || ''} onSelect={value => update(key,value || null)} />)}
        <Field label="Display order" value={form.display_order} onChangeText={value => update('display_order',value)} numeric maxLength={5}
          hint="Lower numbers appear first below the headline." />
        <Toggle label="Select as headline when published" value={form.is_headline} onValueChange={value => update('is_headline',value)} />
        {!!form.publish_at && <Text style={styles.cardSub}>Publication · {dateTimeLabel(form.publish_at,undefined,true)}</Text>}
        {schedule && <CalendarTimeField label="Publication" styles={styles} allowClear={false}
          value={form.publish_at} onChange={value=>update('publish_at',value)}/>}
        <CalendarTimeField label="Expiry (optional)" styles={styles} value={form.expires_at}
          onChange={value=>update('expires_at',value)}/>
        <Toggle label="I checked permissions, attribution, age suitability and safeguarding before publishing."
          value={form.reviewed} onValueChange={value => update('reviewed',value)} />
        {info}
        <View style={{gap:8}}>
          <Action disabled={busy} onPress={showPreview}>Preview post</Action>
          <Action disabled={busy} onPress={() => save(form.status)}>{form.status==='draft' ? 'Save draft' : 'Save changes'}</Action>
          <Action primary disabled={busy} onPress={() => save('published','immediate')}>{form.status==='archived' ? 'Republish now' : 'Publish now'}</Action>
          <Action disabled={busy} onPress={() => schedule ? save('published','schedule') : setSchedule(true)}>
            {schedule?'Confirm scheduled publication':'Schedule publication'}
          </Action>
          {form.status==='published' && <Action disabled={busy} onPress={() => save('draft')}>Unpublish to draft</Action>}
          {form.id && form.status!=='archived' && <Action disabled={busy} onPress={() => save('archived')}>Archive</Action>}
        </View>
      </> : <>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Manage Featured Content</Text>
        {info}
        <Action primary disabled={busy} onPress={() => start(null)}>Create a post</Action>
        {settings && <View style={[styles.card,{gap:10}]}>
          <Text style={styles.cardTitle}>Public settings</Text>
          <Toggle label="Show Featured to the public" value={settings.enabled} onValueChange={value => changeSetting('enabled',value)} />
          <Toggle label="Enable YouTube embedded playback" value={settings.youtube_enabled} onValueChange={value => changeSetting('youtube_enabled',value)} />
          <Toggle label="Enable Instagram embedded playback" value={settings.instagram_enabled} onValueChange={value => changeSetting('instagram_enabled',value)} />
        </View>}
        {posts.map(post => <View key={post.id} style={[styles.card,{gap:7,marginBottom:0}]}>
          <Text style={styles.cardTag}>{publicationLabel(post)}{post.is_headline ? ' · Headline choice' : ''} · Order {post.display_order}</Text>
          <Text style={styles.cardTitle}>{post.title}</Text>
          <Text style={styles.cardSub}>{categories.find(([id]) => id===post.category)?.[1]} · {formats.find(([id]) => id===post.format)?.[1]}</Text>
          <Action disabled={busy} accessibilityLabel={'Edit ' + post.title} onPress={() => edit(post.id)}>Edit</Action>
        </View>)}
      </>}
    </View>
  );
}
