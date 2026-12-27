// SevenThree Hub: lets a signed-in user permanently delete their own account.
// Removes their photos, scrubs their name from logs, then deletes the login.
// Everything else they created (posts, listings, memberships...) is removed
// automatically by the database when the login is deleted.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { completeDeletion, LIST_LIMIT, referencesUserAttachment } from './cleanup.ts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  if (new URL(url).hostname !== 'djinsuxoqmbuxorfiqzd.supabase.co') {
    return json({ error: 'This endpoint is restricted to isolated owner testing' }, 403);
  }
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who, error: whoErr } = await userClient.auth.getUser();
  if (whoErr || !who?.user) return json({ error: 'Please sign in first.' }, 401);
  const caller = who.user.id;
  let sessionClaim: string;
  try {
    const token = req.headers.get('Authorization')?.match(/^Bearer (.+)$/i)?.[1];
    const claims = JSON.parse(atob((token?.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof claims.session_id !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(claims.session_id)) return json({ error: 'Please sign in again.' }, 401);
    sessionClaim = claims.session_id;
  } catch {
    return json({ error: 'Please sign in again.' }, 401);
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  if (body?.confirm !== 'DELETE') return json({ error: 'Deletion was not confirmed.' }, 400);

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  try {
    // Read all pages and fail closed on lookup errors. One user can hold
    // administrative roles in both stores, so deduplicate by account ID.
    const admins = new Set<string>();
    for (let offset = 0;; offset += LIST_LIMIT) {
      const { data, error } = await db.from('user_roles').select('user_id, roles')
        .contains('roles', ['admin']).eq('status', 'approved').order('user_id').order('id').range(offset, offset + LIST_LIMIT - 1);
      if (error || !data) throw new Error('Could not read account roles.');
      for (const row of data) admins.add(row.user_id);
      if (data.length < LIST_LIMIT) break;
    }
    for (let offset = 0;; offset += LIST_LIMIT) {
      const { data, error } = await db.from('profiles').select('id, base_roles')
        .contains('base_roles', ['admin']).order('id').range(offset, offset + LIST_LIMIT - 1);
      if (error || !data) throw new Error('Could not read profile roles.');
      for (const row of data) admins.add(row.id);
      if (data.length < LIST_LIMIT) break;
    }
    if (admins.has(caller) && admins.size === 1) {
      return json(
        { error: 'You are the only administrator. Make someone else an admin before deleting this account.' },
        409,
      );
    }

    const result = await completeDeletion(caller, {
      protectedFixture: async () => {
        for (let offset = 0;; offset += LIST_LIMIT) {
          const { data, error } = await db.from('club_events').select('id, scoresheet_urls')
            .not('scoresheet_urls', 'is', null).order('id').range(offset, offset + LIST_LIMIT - 1);
          if (error || !data) throw new Error('Could not verify fixture attachments.');
          if (data.some((row) => (row.scoresheet_urls ?? []).some(
            (value: string) => referencesUserAttachment(value, caller),
          ))) return true;
          if (data.length < LIST_LIMIT) return false;
        }
      },
      freezeMedia: async () => {
        const { data, error } = await db.rpc('freeze_account_media_for_deletion', { actor: caller, session_claim: sessionClaim });
        if (error || data !== true) throw new Error('A photo upload may still be finishing. Retry account deletion.');
      },
      list: async (bucket) => {
        const { data, error } = await db.storage.from(bucket)
          .list(caller, { limit: LIST_LIMIT, sortBy: { column: 'name', order: 'asc' } });
        if (error || !data) throw new Error('Could not verify account photos.');
        return data;
      },
      remove: async (bucket, paths) => {
        const { error } = await db.storage.from(bucket).remove(paths);
        if (error) throw new Error('Could not remove account photos.');
      },
      scrub: async () => {
        const { error } = await db.rpc('delete_user_data', { uid: caller });
        if (error) throw new Error('Could not remove account data.');
      },
      deleteLogin: async () => {
        const { error } = await db.auth.admin.deleteUser(caller);
        if (error) throw new Error('Could not delete the login.');
      },
    });

    if (result === 'protected-fixture') {
      return json({
        error: 'Your account has an official fixture attachment. Please contact support to arrange deletion without losing the match record.',
      }, 409);
    }
    return json({ ok: true });
  } catch {
    return json({ error: 'Account deletion could not be completed. Please retry or contact support.' }, 500);
  }
});
