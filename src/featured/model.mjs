import { sourceUrl as secureUrl, websiteUrl } from '../resources/links.mjs';
export const categories = [
  ['highlights', 'Highlights'], ['interviews', 'Interviews & profiles'],
  ['match-reports', 'Match reports'], ['championships', 'Championships'],
  ['heritage', 'Historic racing'], ['news', 'News & promotion'], ['other', 'Other'],
];

export const formats = [
  ['article', 'Original article'], ['youtube', 'YouTube'],
  ['instagram', 'Instagram'], ['external', 'External article or link'],
];

export const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const photoPath = /^[a-f0-9-]+\.(png|jpeg|webp)$/;

export function httpsUrl(value) {
  const address = secureUrl(value);
  return address ? new URL(address) : null;
}

function sourceHint(format) {
  return ['youtube','instagram'].includes(format)
    ? 'Use a supported HTTPS video link from the selected provider.'
    : 'Enter a valid source website such as example.org/report (HTTP or HTTPS).';
}

export function videoSource(format, input) {
  const url = httpsUrl(input);
  if (!url) return null;
  if (format === 'youtube') {
    const parts = url.pathname.split('/').filter(Boolean);
    const isYoutube = ['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname);
    const kind = url.hostname === 'youtu.be' && parts.length === 1 ? 'short-link'
      : isYoutube && parts.length === 1 && parts[0] === 'watch' ? 'watch'
      : isYoutube && parts.length === 2 && ['shorts', 'live'].includes(parts[0]) ? parts[0] : null;
    const id = kind === 'watch' ? url.searchParams.get('v') : kind === 'short-link' ? parts[0] : parts[1];
    if (!kind || !/^[A-Za-z0-9_-]{11}$/.test(id || '')) return null;
    const path = kind === 'shorts' || kind === 'live' ? '/' + kind + '/' : '/watch?v=';
    return { id, kind, portrait: kind === 'shorts', url: 'https://www.youtube.com' + path + id };
  }
  if (format === 'instagram' && ['instagram.com','www.instagram.com'].includes(url.hostname)) {
    const match = /^\/(reel|p)\/([A-Za-z0-9_-]{3,40})\/?$/.exec(url.pathname);
    if (!match) return null;
    return { id:match[2], kind:match[1], portrait:match[1] === 'reel',
      url:'https://www.instagram.com/' + match[1] + '/' + match[2] + '/' };
  }
  return null;
}

export function sourceUrl(format, input) {
  if (format === 'youtube' || format === 'instagram') return videoSource(format, input)?.url || null;
  return websiteUrl(input);
}

export function canEmbed(post, settings) {
  return !!(settings?.enabled && settings?.[post.format + '_enabled'] && videoSource(post.format, post.source_url));
}

export function playerDocument(post) {
  const video = videoSource(post.format, post.source_url);
  if (!video) return null;
  const styles = 'html,body{margin:0;background:#111;color:#fff;font:16px system-ui} iframe{display:block;border:0;width:100%;height:100vh} blockquote{margin:0 auto;max-width:540px} a{color:#fff}';
  if (post.format === 'youtube') {
    return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
      '<meta name="referrer" content="strict-origin-when-cross-origin"><style>' + styles + '</style>' +
      '<iframe title="YouTube video" src="https://www.youtube-nocookie.com/embed/' + video.id +
      '?autoplay=0&amp;playsinline=1" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></html>';
  }
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
    '<meta name="referrer" content="strict-origin-when-cross-origin"><style>' + styles + '</style>' +
    '<blockquote class="instagram-media" data-instgrm-permalink="' + video.url + '" data-instgrm-version="14">' +
    '<a href="' + video.url + '" target="_blank" rel="noopener noreferrer">View on Instagram</a></blockquote>' +
    '<script async src="https://www.instagram.com/embed.js"></script></html>';
}

export function parseArticle(text) {
  return String(text || '').trim().split(/\n\s*\n/).filter(Boolean).map(raw => {
    const part = raw.trim();
    const photo = /^!\[([^\]\n]*)\]\(([^)]+)\)$/.exec(part);
    if (photo) {
      if (!photoPath.test(photo[2])) throw new Error('Choose an uploaded photo for this article.');
      return { type:'photo', text:photo[1], path:photo[2] };
    }
    const link = /^\[([^\]\n]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      const url = websiteUrl(link[2]);
      if (!url) throw new Error('Article links must use a valid HTTP or HTTPS website address.');
      return { type:'link', text:link[1], url };
    }
    return part.startsWith('## ') ? { type:'heading', text:part.slice(3).trim() }
      : { type:'paragraph', text:part };
  });
}

export function articleText(blocks = []) {
  return blocks.map(block => {
    if (block.type === 'heading') return '## ' + block.text;
    if (block.type === 'photo') return '![' + block.text + '](' + block.path + ')';
    if (block.type === 'link') return '[' + block.text + '](' + block.url + ')';
    return block.text;
  }).join('\n\n');
}

export function publicationLabel(post, now = Date.now()) {
  if (post.status === 'archived') return 'Archived';
  if (post.status !== 'published') return 'Draft';
  if (Date.parse(post.publish_at) > now) return 'Scheduled';
  if (post.expires_at && Date.parse(post.expires_at) <= now) return 'Expired';
  return 'Published';
}

export function publicationDate(text, field) {
  if (!text?.trim()) return null;
  const value = text.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{3})?)?(?:Z|[+-]\d{2}:\d{2})$/.test(value)
      || !Number.isFinite(Date.parse(value))) throw new Error(field + ' needs a date, time and time zone. Example 2027-01-10T18:30Z');
  const [year, month, date] = value.slice(0, 10).split('-').map(Number);
  if (new Date(Date.UTC(year, month - 1, date)).getUTCDate() !== date) throw new Error(field + ' has an invalid calendar date.');
  return new Date(value).toISOString();
}

export function publicationIssues(form) {
  const issues = {};
  if (!form.title.trim()) issues.title='Enter a title to save this post.';
  if (!form.description.trim()) issues.description='Add a short description for readers.';
  if (!form.attribution.trim()) issues.attribution='Credit the creator or author and include any required photo credits.';
  if (form.format==='article' && !form.body.trim()) issues.body='Write the article or add a photo.';
  if (form.format!=='article' && !form.source_url?.trim()) issues.source_url='Add the original source URL.';
  if (form.source_url?.trim() && !sourceUrl(form.format,form.source_url)) issues.source_url=sourceHint(form.format);
  if (!form.reviewed) issues.reviewed='Complete the editorial review after your last change.';
  return issues;
}

export function editorialValues(form, status, now, immediate = false) {
  const title = form.title.trim();
  const description = form.description.trim();
  const attribution = form.attribution.trim();
  const url = form.source_url?.trim() ? sourceUrl(form.format, form.source_url) : null;
  const cover_alt = form.cover_alt.trim();
  const article = form.format === 'article' ? parseArticle(form.body) : [];
  const order = form.display_order?.trim() || '0';
  if (!title) throw new Error('Enter a title.');
  if (!/^\d{1,5}$/.test(order)) throw new Error('Display order must be between 0 and 99999.');
  if (form.source_url?.trim() && !url) throw new Error(sourceHint(form.format));
  if (article.some(block => (block.type !== 'photo' && !block.text) || block.text.length > 5000)) throw new Error('Keep each article block between 1 and 5000 characters.');
  if (JSON.stringify(article).length > 60000) throw new Error('This article is too long.');
  const publish_at = immediate ? new Date(now).toISOString()
    : publicationDate(form.publish_at, 'Publication') || (status === 'published' ? new Date(now).toISOString() : null);
  const expires_at = publicationDate(form.expires_at, 'Expiry');
  if (publish_at && expires_at && expires_at <= publish_at) throw new Error('Expiry must be after publication.');
  if (status === 'published') {
    const missing=Object.values(publicationIssues(form));
    if (missing.length) throw new Error(missing.join('\n'));
    if (form.format === 'article' ? !article.length : !url) throw new Error('Add the article content or original source.');
  }
  return {
    title,description,attribution,cover_alt,article,status,publish_at,expires_at,
    source_url:url, format:form.format,category:form.category,cover_path:form.cover_path || null,
    is_headline:form.is_headline,reviewed:form.reviewed,display_order:Number(order),
    club_id:form.club_id || null,match_id:form.match_id || null,league_id:form.league_id || null,
  };
}
