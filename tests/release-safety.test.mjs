import test from 'node:test';
import assert from 'node:assert/strict';
import { diagnostics, supportDraft } from '../src/safety/diagnostics.mjs';
import { stripPhotoMetadata } from '../supabase/functions/_shared/photo.mjs';
const data={configured:'1.2',version:'2.3',build:'456',platform:'ios',os:'27',model:'Phone',email:'secret',password:'secret',id:'secret',token:'secret'};
test('Expo Go ignores the host binary',()=>{
  const text=diagnostics({...data,go:true});
  assert.match(text,/1\.2.*\nEnvironment · Expo Go/);
  assert.doesNotMatch(text,/456|2\.3|secret/);
});
test('native support drafts contain editable, allowlisted details',()=>{
  const url=new URL(supportDraft('test@example.org',diagnostics(data),'&bcc=other'));
  assert.deepEqual([...url.searchParams.keys()],['subject','body']);
  assert.match(url.searchParams.get('body'),/Describe the problem.*2\.3.*Build · 456.*Phone/s);
  assert.doesNotMatch(decodeURIComponent(url.href),/secret|1\.2/);
  assert.doesNotMatch(diagnostics({configured:'1'}),/undefined|Build/);
});
test('image scrubber drops metadata, comments and trailers and fails closed',()=>{
  const jpeg=(...a)=>Uint8Array.from(a).buffer;
  const scan=[255,192,0,3,8,255,218,0,2,11,255,0,255,217];
  for(const type of [224,225,237,254]){
    assert.deepEqual(stripPhotoMetadata(jpeg(255,216,255,type,0,4,42,42,...scan,42)),jpeg(255,216,...scan));
  }
  for(const bad of [[],[255,216,255,225,255],[255,216,...scan.slice(0,-1)],[255,216,255,194,0,2]]) assert.throws(()=>stripPhotoMetadata(jpeg(...bad)));
});
