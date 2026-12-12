import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { websiteUrl, sourceUrl } from '../src/resources/links.mjs';
import { parseArticle, sourceUrl as featured } from '../src/featured/model.mjs';

test('ordinary outbound links default to HTTPS and retain explicit HTTP',()=>{
  for (const [value,expected] of [
    [' www.example.com/report ','https://www.example.com/report'],
    ['example.com/report','https://example.com/report'],
    ['https://example.org/report?q=a%20b#race','https://example.org/report?q=a%20b#race'],
    ['http://example.org/article','http://example.org/article']
  ]) {
    assert.equal(websiteUrl(value),expected);
    assert.equal(featured('article',value),expected);
    assert.equal(parseArticle('[Read]('+value+')')[0].url,expected);
  }
  assert.equal(sourceUrl('http://example.org/article'),null);
  assert.equal(featured('youtube','youtu.be/abcdefghijk'),'https://www.youtube.com/watch?v=abcdefghijk');
  assert.equal(featured('youtube','http://youtu.be/abcdefghijk'),null);
  assert.equal(featured('instagram','http://instagram.com/reel/abcd/'),null);
});

test('ordinary links reject unsafe and ambiguous input before opening',()=>{
  for(const value of ['javascript:alert(1)','data:text/html,a','file:///tmp/a','//safe.org','http:bad.org',
    'https://name:password@safe.org','a..org','example-.org','-bad.org','site.local','127.0.0.1',
    'safe.org/a b','safe.org/%zz','safe.org\\bad','safe.org:80','safe.org/\u0001','https://a.org/'+'a'.repeat(2048)]) {
    assert.equal(websiteUrl(value),null,value);
    assert.equal(featured('external',value),null,value);
  }
});

test('mobile surfaces retain public championships and ordinary administration only',()=>{
  const app=readFileSync(new URL('../App.js',import.meta.url),'utf8');
  const hub=readFileSync(new URL('../src/championships/ChampionshipHub.js',import.meta.url),'utf8');
  assert.doesNotMatch(app+hub,/manage_championship|publish_championship|confirm_championship|Championship(Editor|Decisions)|championship_permissions|Create championship|Manage championship/i);
  for(const marker of ['Submit championship information','manage_standings','manage_fixtures','canEditMatchOrLiveScore','League Management']) assert.ok(app.includes(marker),marker);
  for(const marker of ['championship_follows','championship_draws','championship_qualifiers','championship_result_rows',".neq('status','draft')"]) assert.ok(hub.includes(marker),marker);
});
