// SevenThree Hub: lets a signed-in user permanently delete their own account.
// Removes their photos, scrubs their name from logs, then deletes the login.
// Everything else they created (posts, listings, memberships...) is removed
// automatically by the database when the login is deleted.
// ALREADY DEPLOYED to the live project. Kept here as the source of record.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who, error: whoErr } = await userClient.auth.getUser();
  if (whoErr || !who?.user) return json({ error: 'Please sign in first.' }, 401);
  const caller = who.user.id;

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }
  if (body.confirm !== 'DELETE') return json({ error: 'Deletion was not confirmed.' }, 400);

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  // Never let the last administrator delete themselves and lock everyone out
  const admins = new Set<string>();
  const { data: roleRows } = await db.from('user_roles').select('user_id, roles');
  (roleRows ?? []).forEach((r) => {
    if ((r.roles ?? []).includes('admin')) admins.add(r.user_id);
  });
  const { data: profRows } = await db.from('profiles').select('id, base_roles');
  (profRows ?? []).forEach((p) => {
    if ((p.base_roles ?? []).includes('admin')) admins.add(p.id);
  });
  if (admins.has(caller) && admins.size === 1) {
    return json(
      { error: 'You are the only administrator. Make someone else an admin before deleting this account.' },
      409,
    );
  }

  const { error: scrubErr } = await db.rpc('delete_user_data', { uid: caller });
  if (scrubErr) return json({ error: 'Could not remove your data. Please contact support.' }, 500);

  // Photos live under a folder named after the user id
  try {
    for (let attempt = 0; attempt < 20; attempt++) {
      const { data: files } = await db.storage.from('discussion-photos').list(caller, { limit: 100 });
      if (!files || files.length === 0) break;
      const { error: rmErr } = await db.storage
        .from('discussion-photos')
        .remove(files.map((f) => `${caller}/${f.name}`));
      if (rmErr || files.length < 100) break;
    }
  } catch (_e) {
    // photo clean-up is best effort; the account is still deleted below
  }

  const { error: delErr } = await db.auth.admin.deleteUser(caller);
  if (delErr) return json({ error: 'Could not delete the account. Please contact support.' }, 500);

  return json({ ok: true });
});
