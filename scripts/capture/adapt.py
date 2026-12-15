from pathlib import Path
import json,subprocess,base64
data=json.loads(Path('/tmp/input.json').read_text())
assert len(data['clubs'])==4
import urllib.request
data['images']={}
for row in data['logos']:
 path=row['object_path']
 img=urllib.request.urlopen('https://djinsuxoqmbuxorfiqzd.supabase.co/storage/v1/object/public/club-logos/'+path,timeout=20).read()
 assert img.startswith(b'\x89PNG')
 data['images'][path]='data:image/png;base64,'+base64.b64encode(img).decode()
s=Path('supabase.js')
a=s.read_text().replace('export const supabase = createClient(phase3Origin, publishableKey, {',Path('scripts/capture/fixture.js').read_text()+'''
export const supabase = createClient(phase3Origin, publishableKey, {
  global:{fetch:localFetch},''')
assert 'fetch:localFetch' in a
a+="""
supabase.auth.onAuthStateChange = callback=>{
 let active=true;
 setTimeout(()=>{if(active)callback('INITIAL_SESSION',session)},1);
 return {data:{subscription:{unsubscribe(){active=false}}}};
};
supabase.auth.getSession=async()=>({data:{session}});
supabase.auth.getUser=async()=>({data:{user:session.user}});
supabase.storage.from=()=>({getPublicUrl:key=>({data:{publicUrl:sample.images[key]}})});
"""
s.write_text(a)
Path('capture-data.json').write_text(json.dumps(data))
