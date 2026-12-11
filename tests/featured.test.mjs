import test from 'node:test';
import assert from 'node:assert/strict';
import {
  articleText, canEmbed, editorialValues, httpsUrl, parseArticle, playerDocument,
  publicationDate, publicationLabel, sourceUrl, videoSource,
} from '../src/featured/model.mjs';

const id = 'M7lc1UVf-VE';
const now = Date.parse('2026-12-08T18:00:00Z');
const draft = {
  title:'Winter training', description:'A rider interview', attribution:'Hub editorial team',
  source_url:'', cover_path:null, cover_alt:'', category:'interviews',format:'article',
  body:'## The first corner\n\nPractice makes a difference.',display_order:'20',
  is_headline:true, reviewed:false,
};

test('standard YouTube, short links, Shorts and live broadcasts normalize to approved URLs', () => {
  assert.deepEqual(videoSource('youtube','https://youtu.be/' + id + '?si=tracking'),{
    id,kind:'short-link',portrait:false,url:'https://www.youtube.com/watch?v=' + id,
  });
  assert.equal(videoSource('youtube','https://m.youtube.com/watch?v=' + id).portrait,false);
  assert.equal(videoSource('youtube','https://www.youtube.com/shorts/' + id).portrait,true);
  assert.equal(videoSource('youtube','https://www.youtube.com/live/' + id).kind,'live');
  assert.equal(sourceUrl('instagram','https://instagram.com/reel/A1b2cDEF/?igsh=tracking'),'https://www.instagram.com/reel/A1b2cDEF/');
  assert.equal(videoSource('instagram','https://instagram.com/p/A1b2cDEF/').portrait,false);
});

test('unsafe and lookalike links are rejected', () => {
  for (const url of ['javascript:alert(1)','http://example.org','//example.org','https://localhost',
    'https://127.0.0.1/','https://youtube.com@attacker.org/','https://www.youtube.com\\@evil.org/',
    'https://www.youtube.com:443/watch?v='+id]) {
    assert.equal(httpsUrl(url),null,url);
  }
  assert.equal(videoSource('youtube','https://youtube.com.attacker.org/watch?v='+id),null);
  assert.equal(videoSource('youtube','https://www.youtube.com/redirect?q=https://attacker.org'),null);
  assert.equal(videoSource('instagram','https://www.instagram.com/reel/A1b2cDEF/%22'),null);
  assert.equal(videoSource('instagram','https://www.instagram.com/stories/A1b2cDEF/'),null);
});

test('players are independently gated and use constrained provider markup', () => {
  const youtube = {format:'youtube',source_url:'https://youtu.be/'+id};
  const instagram = {format:'instagram',source_url:'https://www.instagram.com/reel/A1b2cDEF/'};
  assert.equal(canEmbed(youtube,{enabled:true,youtube_enabled:false,instagram_enabled:true}),false);
  assert.equal(canEmbed(instagram,{enabled:true,youtube_enabled:true,instagram_enabled:false}),false);
  assert.equal(canEmbed(youtube,{enabled:false,youtube_enabled:true}),false);
  assert.equal(canEmbed(youtube,{enabled:true,youtube_enabled:true}),true);
  assert.equal(canEmbed(instagram,{enabled:true,instagram_enabled:true}),true);
  assert.match(playerDocument(youtube),/youtube-nocookie\.com\/embed\/M7lc1UVf-VE\?autoplay=0/);
  assert.match(playerDocument(youtube),/allowfullscreen/);
  assert.match(playerDocument(instagram),/www\.instagram\.com\/embed\.js/);
  assert.equal(playerDocument({...youtube,source_url:'https://example.org'}),null);
});

test('article blocks round-trip links, headings, paragraphs and editor-uploaded images', () => {
  const body = '## Opening lap\n\n<img src=x onerror=alert(1)> stays literal.\n\n[Source](https://example.org/)\n\n![Rider in a blue jersey](1ab2-cd34.jpeg)';
  const blocks = parseArticle(body);
  assert.deepEqual(blocks.map(block => block.type),['heading','paragraph','link','photo']);
  assert.equal(articleText(blocks),body);
  assert.throws(() => parseArticle('[Bad](javascript:alert)'),/HTTPS/);
  assert.throws(() => parseArticle('![Photo](https://example.org/image.png)'),/uploaded photo/);
});

test('submission keeps drafts private and requires an editorial review for publication', () => {
  assert.equal(editorialValues(draft,'draft',now).publish_at,null);
  assert.throws(() => editorialValues(draft,'published',now),/editorial review/);
  const ready = {...draft,reviewed:true};
  assert.equal(editorialValues(ready,'published',now,true).publish_at,new Date(now).toISOString());
  assert.equal(editorialValues({...ready,cover_path:'a.jpeg'},'published',now).cover_alt,'');
  assert.equal(parseArticle('![](a.jpeg)')[0].text,'');
  assert.throws(() => editorialValues({...ready,format:'youtube'},'published',now),/original source/);
  assert.throws(() => editorialValues({...ready,display_order:'1.5'},'published',now),/Display order/);
});

test('publication, expiry and archive labels respect explicit time zones', () => {
  assert.throws(() => publicationDate('2026-12-12T18:00','Publication'),/time zone/);
  assert.throws(() => publicationDate('2027-02-30T18:00Z','Publication'),/calendar date/);
  assert.equal(publicationDate('2027-01-07T19:00+01:00','Publication'),'2027-01-07T18:00:00.000Z');
  const form = {...draft,reviewed:true,publish_at:'2027-01-07T19:00+01:00',expires_at:'2027-02-07T19:00Z'};
  const scheduled = editorialValues(form,'published',now);
  assert.equal(publicationLabel(scheduled,now),'Scheduled');
  assert.equal(publicationLabel(scheduled,Date.parse('2027-01-20')),'Published');
  assert.equal(publicationLabel(scheduled,Date.parse('2027-02-10')),'Expired');
  assert.equal(publicationLabel({...scheduled,status:'archived'},now),'Archived');
  assert.throws(() => editorialValues({...form,expires_at:'2026-12-09T19:00Z'},'published',now),/Expiry must be after/);
});
