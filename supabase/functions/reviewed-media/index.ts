// Isolated only. Client receives image bytes and opaque IDs, never Storage URLs.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import { stripPhotoMetadata } from '../_shared/photo.mjs';

const headers = { 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
const deny = () => new Response('Unavailable', { status: 403, headers });
const communityLimit = 1048576;
const officialLimit = 5242880;

async function readBoundedBody(req: Request, limit: number) {
  if (!req.body || Number(req.headers.get('content-length')) > limit) throw new Error('Photo too large');
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        await reader.cancel();
        throw new Error('Photo too large');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const buffer = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return buffer.buffer;
}

Deno.serve(async req => {
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    if (req.method !== 'POST' || new URL(url).hostname !== 'djinsuxoqmbuxorfiqzd.supabase.co') return deny();
    const token = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return deny();
    const db = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const { data: { user } } = await db.auth.getUser(token);
    if (!user) return deny();
    const claims = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof claims.session_id !== 'string') return deny();

    const ticket = req.headers.get('case-ticket');
    if (ticket) {
      const input = { actor: user.id, ticket, session_claim: claims.session_id };
      const { data: evidence, error } = await db.rpc('case_media_access', input);
      if (error || !evidence) return deny();
      const { data } = await db.storage.from(evidence.bucket).download(evidence.path);
      if (!data) return deny();
      const { data: current } = await db.rpc('case_media_access', input);
      return current?.bucket === evidence.bucket && current?.path === evidence.path
        ? new Response(data, { headers: { ...headers, 'Content-Type': 'image/jpeg' } })
        : deny();
    }

    const upload = req.headers.get('content-type') === 'image/jpeg';
    const purpose = req.headers.get('purpose');
    const subject = req.headers.get('subject');
    const official = purpose === 'official';
    const asset = upload ? crypto.randomUUID() : req.headers.get('asset');
    const identity = { actor: user.id, asset, session_claim: claims.session_id };
    const photo = db.storage.from(official ? 'official-fixture-photos' : 'reviewed-photos');
    const authorise = async (operation: 'reserve' | 'read' | 'complete') => {
      const { data, error } = official
        ? await db.rpc('official_attachment_access', { ...identity, fixture: subject, operation })
        : await db.rpc('media_authorise', { ...identity, purpose, source_id: subject, uploading: operation === 'reserve' });
      return error ? null : data;
    };

    if (upload) {
      if (req.headers.get('rights') !== 'confirmed') return deny();
      const body = await readBoundedBody(req, official ? officialLimit : communityLimit);
      const bytes = stripPhotoMetadata(body, official ? 4096 : 2048);
      if (!bytes) return deny();
      const path = await authorise('reserve');
      if (!path) return deny();
      // Do not remove on an ambiguous Storage upload error. The object may
      // have committed. Finalisation is required before any image can be read.
      try {
        const { error } = await photo.upload(path, bytes, { contentType: 'image/jpeg', cacheControl: '0', upsert: false });
        if (error) throw error;
      } catch {
        await db.rpc(official ? 'discard_failed_official_attachment' : 'discard_failed_media', { actor: user.id, asset });
        return deny();
      }
      const ready = official ? (await authorise('complete')) === path
        : (await db.rpc('finish_media_upload', identity)).data === true;
      if (!ready) {
        const { error } = await photo.remove([path]);
        if (!error) await db.rpc(official ? 'discard_failed_official_attachment' : 'discard_failed_media', { actor: user.id, asset });
        return deny();
      }
      return Response.json({ asset }, { headers });
    }

    const path = await authorise('read');
    if (!path) return deny();
    const { data } = await photo.download(path);
    return data && await authorise('read') === path
      ? new Response(data, { headers: { ...headers, 'Content-Type': 'image/jpeg' } })
      : deny();
  } catch {
    return deny();
  }
});
