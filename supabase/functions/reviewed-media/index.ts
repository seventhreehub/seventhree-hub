// Isolated only. Return image bytes without signed links, object names or owner IDs.
import {createClient} from 'npm:@supabase/supabase-js@2.120.0';
import {stripPhotoMetadata} from '../_shared/photo.mjs';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const deny=()=>new Response('Unavailable',{status:403,headers});
Deno.serve(async req=>{
 try{
  const url=Deno.env.get('SUPABASE_URL')!;
  if(req.method!=='POST'||new URL(url).hostname!=='djinsuxoqmbuxorfiqzd.supabase.co')return deny();
  const token=req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
  if(!token)return deny();
  const db=createClient(url,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,{auth:{persistSession:false}});
  const {data:{user}}=await db.auth.getUser(token);
  if(!user)return deny();
  // The Auth server has verified this exact token. Only read its session ID here.
  const claims=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
  if(typeof claims.session_id!=='string')return deny();
  const upload=req.headers.get('content-type')==='image/jpeg';
  const asset=upload?crypto.randomUUID():req.headers.get('asset');
  let bytes;
  if(upload){
   if(req.headers.get('rights')!=='confirmed'||Number(req.headers.get('content-length'))>1048576)return deny();
   const body=await req.arrayBuffer();
   if(body.byteLength>1048576)return deny();
   bytes=stripPhotoMetadata(body);
  }
  const access={actor:user.id,asset,purpose:req.headers.get('purpose'),source_id:req.headers.get('subject'),session_claim:claims.session_id};
  const {data:path,error}=await db.rpc('media_authorise',{...access,uploading:upload});
  if(error||!path)return deny();
  const bucket=db.storage.from('reviewed-photos');
  if(bytes){
   try{
    const {error}=await bucket.upload(path,bytes,{contentType:'image/jpeg',cacheControl:'0',upsert:false});
    if(error)throw error;
   }catch{
    // A network error can follow a committed upload. SQL preserves any matching object.
    await db.rpc('discard_failed_media',{actor:user.id,asset});
    return deny();
   }
   return Response.json({asset},{headers});
  }
  const {data}=await bucket.download(path);
  if(!data)return deny();
  const {data:currentPath,error:recheckError}=await db.rpc('media_authorise',{...access,uploading:false});
  return !recheckError&&currentPath===path
   ?new Response(data,{headers:{...headers,'Content-Type':'image/jpeg'}})
   :deny();
 }catch{return deny();}
});
