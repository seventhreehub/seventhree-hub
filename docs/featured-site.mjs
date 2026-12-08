import { featuredBackend } from './featured-config.mjs';
import { canEmbed, httpsUrl, photoPath, playerDocument, sourceUrl, uuid, videoSource } from './featured-model.mjs';

const root = document.querySelector('#features');
const heading = document.querySelector('.page-title');
const id = new URLSearchParams(location.search).get('post');
const detail = uuid.test(id || '') ? id : null;
let rendered;

function node(tag, text, css) {
  const item = document.createElement(tag);
  if (text) item.textContent = text;
  if (css) item.className = css;
  return item;
}

function link(text, url, css) {
  const anchor = node('a',text,css);
  anchor.href = url;
  return anchor;
}

function outgoing(text, url, css) {
  const anchor = link(text,url,css);
  anchor.rel = 'noopener noreferrer';
  anchor.target = '_blank';
  return anchor;
}

function detailHref(post) {
  return 'featured.html?post=' + encodeURIComponent(post.id);
}

async function query(path,body) {
  const response = await fetch(featuredBackend.url + path,{
    method:'POST',headers:{apikey:featuredBackend.key,'Content-Type':'application/json'},
    body:JSON.stringify(body),cache:'no-store',credentials:'omit',
  });
  if (!response.ok) throw new Error('Featured is unavailable');
  return response.json();
}

async function photos(paths) {
  const selected = [...new Set(paths.filter(value => photoPath.test(value || '')))];
  if (!selected.length) return {};
  const assets = await query('/storage/v1/object/sign/featured-media',{paths:selected,expiresIn:120});
  return Object.fromEntries(assets.filter(item => selected.includes(item.path) && item.signedURL?.startsWith('/object/sign/featured-media/'))
    .map(item => [item.path,featuredBackend.url + '/storage/v1' + item.signedURL]));
}

function cover(post, urls) {
  if (!urls[post.cover_path]) return null;
  const image = node('img',null,'cover');
  image.src = urls[post.cover_path];
  image.alt = post.cover_alt || '';
  return image;
}

function card(post,urls,headline) {
  const image = cover(post,urls);
  const classes = 'feature' + (headline ? ' headline' : '') + (image ? '' : ' text-only');
  const article = node('article',null,classes);
  const anchor = link(null,detailHref(post));
  if (image) anchor.append(image);
  const copy = node('div',null,'feature-copy');
  if (headline) copy.append(node('p','Headline feature','kicker'));
  copy.append(node('h2',post.title),node('p',post.description),node('p',post.attribution,'attribution'));
  anchor.append(copy);
  article.append(anchor);
  return article;
}

function videoPanel(post) {
  const provider = post.format === 'instagram' ? 'Instagram' : 'YouTube';
  const box = node('div',null,'video-box');
  const load = node('button','Load ' + provider + ' player');
  load.type = 'button';
  const note = node('p','Playing this video connects to ' + provider + '. Its privacy settings and ads may apply.');
  load.addEventListener('click',() => {
    const frame = node('iframe',null,videoSource(post.format,post.source_url)?.portrait ? 'video portrait' : 'video');
    frame.title = provider + ' player';
    frame.sandbox = post.format === 'instagram' ? 'allow-scripts allow-presentation' : 'allow-scripts allow-same-origin allow-presentation';
    frame.allow = 'encrypted-media; picture-in-picture; fullscreen';
    frame.allowFullscreen = true;
    frame.srcdoc = playerDocument(post);
    const close = node('button','Close player');
    close.type = 'button';
    close.addEventListener('click',() => { box.replaceChildren(note,load); load.focus(); });
    box.replaceChildren(frame,close);
    close.focus();
  });
  box.append(note,load);
  return box;
}

function article(post,urls,settings) {
  const body = node('article',null,'article');
  body.append(link('← Back to Featured','featured.html','back'),
    node('p',post.format==='article' ? 'SevenThree Hub editorial' : 'From the community','kicker'),
    node('h1',post.title),node('p',post.description,'dek'),node('p',post.attribution,'attribution'));
  const image = cover(post,urls);
  if (image) body.append(image);
  if (canEmbed(post,settings)) body.append(videoPanel(post));
  const original = sourceUrl(post.format,post.source_url);
  const platform = post.format==='instagram' ? 'Instagram' : 'YouTube';
  if (original) body.append(outgoing(videoSource(post.format,original) ? 'Open on ' + platform : 'Open original source',original,'original'));
  for (const block of post.article || []) {
    if (block.type==='heading') body.append(node('h2',block.text));
    if (block.type==='paragraph') body.append(node('p',block.text));
    if (block.type==='link') {
      const href = httpsUrl(block.url);
      if (href) body.append(outgoing(block.text,href.href));
    }
    if (block.type==='photo' && urls[block.path]) {
      const figure = node('figure');
      const img = node('img');
      img.src = urls[block.path];
      img.alt = block.text;
      figure.append(img,node('figcaption',block.text));
      body.append(figure);
    }
  }
  for (const [kind,target,name] of [
    ['club',post.club_id,post.club_name],['match',post.match_id,post.match_name],['league',post.league_id,post.league_name],
  ]) {
    if (uuid.test(target || '') && name) body.append(link('Open ' + name + ' in the app','seventhreehub://' + kind + '/' + target,'original'));
  }
  return body;
}

async function load() {
  if (!featuredBackend) {
    root.textContent = 'There are no features to read right now.';
    root.setAttribute('aria-busy','false');
    return;
  }
  try {
    const data = await query('/rest/v1/rpc/featured_page',detail ? {post_id:detail} : {});
    const fingerprint = JSON.stringify(data);
    if (fingerprint === rendered) return;
    const posts = data.posts || [];
    const pictures = await photos(posts.flatMap(post => [post.cover_path,...(post.article || []).map(block => block.path)])).catch(() => ({}));
    if (detail && posts.length) {
      heading.hidden = true;
      document.title = posts[0].title + ' | SevenThree Hub';
      root.replaceChildren(article(posts[0],pictures,data.settings));
    } else {
      heading.hidden = false;
      if (!posts.length) root.replaceChildren(node('p',detail ? 'This feature is no longer available.' : 'There are no features to read right now.'));
      else {
        const grid = node('div',null,'grid');
        grid.append(...posts.slice(1).map(post => card(post,pictures,false)));
        root.replaceChildren(card(posts[0],pictures,true),grid);
      }
    }
    rendered = fingerprint;
  } catch {
    rendered = null;
    heading.hidden = false;
    root.replaceChildren(node('p','Featured is unavailable. Please try again shortly.'));
  } finally {
    root.setAttribute('aria-busy','false');
  }
}
void load();
if (featuredBackend) {
  setInterval(() => { if (!document.hidden) void load(); },45000);
  document.addEventListener('visibilitychange',() => { if (!document.hidden) void load(); });
}
