// SevenThree Hub: lets a signed-in user permanently delete their own account.
// Removes their photos, scrubs their name from logs, then deletes the login.
// Everything else they created (posts, listings, memberships...) is removed
// automatically by the database when the login is deleted.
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
  const [approvedRoles, profiles] = await Promise.all([
    db.from('user_roles').select('user_id').eq('status', 'approved').contains('roles', ['admin']),
    db.from('profiles').select('id').contains('base_roles', ['admin']),
  ]);
  if (approvedRoles.error || profiles.error) {
    return json({ error: 'Could not verify administrator access. Please try again.' }, 500);
  }
  (approvedRoles.data ?? []).forEach((r) => {
    admins.add(r.user_id);
  });
  (profiles.data ?? []).forEach((p) => {
    admins.add(p.id);
  });
  if (admins.has(caller) && admins.size === 1) {
    return json(
      { error: 'You are the only administrator. Make someone else an admin before deleting this account.' },
      409,
    );
  }

  // Delete only the caller's flat photo folders. Read the first page again
  // after each batch because successful removal shifts the remaining files.
  try {
    for (const bucket of ['discussion-photos', 'club-discussion-photos']) {
      const photos = db.storage.from(bucket);
      const pageSize = 100;
      for (let attempt = 0; attempt < 20; attempt++) {
        const { data: files, error: listError } = await photos.list(caller, { limit: pageSize });
        if (listError || !files) throw new Error('Could not list account photos');
        if (files.length === 0) break;
        const { error: removeError } = await photos.remove(files.map((file) => `${caller}/${file.name}`));
        if (removeError) throw new Error('Could not remove account photos');
      }
      const { data: remaining, error: verifyError } = await photos.list(caller, { limit: 1 });
      if (verifyError || !remaining || remaining.length !== 0) throw new Error('Account photos remain');
    }
  } catch {
    return json({ error: 'Could not finish removing your photos. Please try again or contact support.' }, 500);
  }

  const { error: scrubErr } = await db.rpc('delete_user_data', { uid: caller });
  if (scrubErr) return json({ error: 'Could not remove your data. Please contact support.' }, 500);

  const { error: delErr } = await db.auth.admin.deleteUser(caller);
  if (delErr) return json({ error: 'Could not delete the account. Please contact support.' }, 500);

  return json({ ok: true });
});
