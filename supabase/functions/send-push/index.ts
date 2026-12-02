// SevenThree Hub: sends push notifications on behalf of signed-in members.
// The phone never sees anyone else's push token. This function checks who is
// asking, works out who should be told, and talks to Expo's push service.
// ALREADY DEPLOYED to the live project. Kept here as the source of record.
import { createClient } from 'npm:@supabase/supabase-js@2';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const isToken = (t: unknown): t is string =>
  typeof t === 'string' && /^Expo(nent)?PushToken\[.+\]$/.test(t);

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

type Flag = 'notify_announcements' | 'notify_events' | 'notify_marketplace';

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Use POST' }, 405);

  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

  // 1. Who is asking?
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } },
  });
  const { data: who, error: whoErr } = await userClient.auth.getUser();
  if (whoErr || !who?.user) return json({ error: 'Please sign in first.' }, 401);
  const caller = who.user.id;

  const db = createClient(url, serviceKey, { auth: { persistSession: false } });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'Bad request' }, 400);
  }

  // 2. What are they allowed to do?
  const { data: prof } = await db.from('profiles').select('base_roles').eq('id', caller).maybeSingle();
  const { data: myRows } = await db
    .from('user_roles')
    .select('club_id, roles, status')
    .eq('user_id', caller);
  const { data: myGrants } = await db
    .from('admin_grants')
    .select('permission, scope_type, scope_value')
    .eq('user_id', caller)
    .is('revoked_at', null);
  const rows = myRows ?? [];
  const grants = myGrants ?? [];
  const baseRoles: string[] = prof?.base_roles ?? [];
  const isAdmin = baseRoles.includes('admin') || rows.some((r) => r.status === 'approved' && (r.roles ?? []).includes('admin'));
  const leadsClub = (clubId: string) =>
    rows.some(
      (r) =>
        r.club_id === clubId &&
        r.status === 'approved' &&
        (r.roles ?? []).some((x: string) => x === 'club_secretary' || x === 'manager'),
    );

  // Same rules as the database function has_permission()
  const hasPerm = async (perm: string, clubId?: string | null, league?: string | null) => {
    if (isAdmin) return true;
    const mine = grants.filter((g) => g.permission === perm);
    if (mine.length === 0) return false;
    if (mine.some((g) => g.scope_type === 'global')) return true;
    if (clubId && mine.some((g) => g.scope_type === 'club' && g.scope_value === clubId)) return true;
    if (league) {
      const {data:l}=await db.from('leagues').select('id').eq('name',league).maybeSingle();
      if(l&&mine.some(g=>g.scope_type==='league'&&g.scope_value===l.id))return true;
    }
    const regions = mine.filter((g) => g.scope_type === 'region').map((g) => g.scope_value);
    if (regions.length > 0) {
      if (clubId) {
        const { data: c } = await db.from('clubs').select('region').eq('id', clubId).maybeSingle();
        if (c?.region && regions.includes(c.region)) return true;
      }
      if (league) {
        const { data: l } = await db.from('leagues').select('region').eq('name', league).maybeSingle();
        if (l?.region && regions.includes(l.region)) return true;
      }
    }
    return false;
  };

  // Push tokens for a list of users who have not switched this alert type off
  const tokensFor = async (ids: string[], flag: Flag) => {
    if (ids.length === 0) return [] as string[];
    const { data } = await db
      .from('profiles')
      .select('expo_push_token')
      .in('id', ids)
      .or(`${flag}.is.null,${flag}.eq.true`);
    return (data ?? []).map((p) => p.expo_push_token).filter(isToken);
  };

  let title = '';
  let message = '';
  let data: Record<string, unknown> = {};
  let tokens: string[] = [];

  const kind = String(body.kind ?? '');

  if (kind === 'announcement') {
    const clubId = String(body.club_id ?? '');
    if (!clubId) return json({ error: 'Missing details' }, 400);
    const allowed = leadsClub(clubId) || (await hasPerm('send_notifications', clubId, null));
    if (!allowed) return json({ error: 'Not allowed' }, 403);

    // Only the announcement you just posted (last 15 minutes) can be pushed
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: ann } = await db
      .from('club_announcements')
      .select('title, body, target_roles')
      .eq('club_id', clubId)
      .eq('author_id', caller)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!ann) return json({ error: 'No recent announcement found.' }, 404);

    const { data: club } = await db.from('clubs').select('name').eq('id', clubId).maybeSingle();
    const { data: members } = await db
      .from('user_roles')
      .select('user_id, roles')
      .eq('club_id', clubId)
      .eq('status', 'approved');

    const targets: string[] = ann.target_roles ?? [];
    const ids = new Set<string>(
      (members ?? [])
        .filter((m) => (m.roles ?? []).some((r: string) => targets.includes(r)))
        .map((m) => m.user_id),
    );
    ids.add(caller);

    tokens = await tokensFor([...ids], 'notify_announcements');
    title = `${club?.name ?? 'Club'} Announcement`;
    message = clip(`${ann.title}: ${ann.body}`, 200);
    data = { clubId };
  } else if (kind === 'event') {
    const eventId = String(body.event_id ?? '');
    const clubId = String(body.club_id ?? '');
    if (!eventId || !clubId) return json({ error: 'Missing details' }, 400);

    const { data: ev } = await db
      .from('club_events')
      .select('id, club_id, participating_club_ids, created_by, scorekeeper_ids, event_type, title, event_date, competition')
      .eq('id', eventId)
      .maybeSingle();
    if (!ev) return json({ error: 'Event not found' }, 404);

    const involved = ev.club_id === clubId || (ev.participating_club_ids ?? []).includes(clubId);
    if (!involved) return json({ error: 'That club is not part of this event' }, 400);

    const allowed =
      leadsClub(clubId) ||
      (await hasPerm('send_notifications', clubId, null)) ||
      (await hasPerm('manage_fixtures', ev.club_id, ev.competition));
    if (!allowed) return json({ error: 'Not allowed' }, 403);

    const { data: club } = await db.from('clubs').select('name').eq('id', clubId).maybeSingle();
    const { data: members } = await db
      .from('user_roles')
      .select('user_id')
      .eq('club_id', clubId)
      .eq('status', 'approved');

    tokens = await tokensFor((members ?? []).map((m) => m.user_id), 'notify_events');
    title = `${club?.name ?? 'Club'}: ${ev.event_type === 'training' ? 'Training Session' : 'Fixture Availability'}`;
    message = clip(`${ev.title} (${ev.event_date}) — Tap to confirm Going / Not Going.`, 200);
    data = { clubId, eventId };
  } else if (kind === 'news') {
    if (!(await hasPerm('post_news')) || !(await hasPerm('send_notifications'))) return json({error:'Not allowed'},403);
    const newsId=String(body.news_id??'');
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(newsId))return json({error:'Valid news ID required'},400);
    const since=new Date(Date.now()-15*60*1000).toISOString();
    const {data:post,error:postError}=await db.from('news_posts').select('id')
      .eq('id',newsId).eq('author_id',caller).gte('created_at',since).maybeSingle();
    if(postError||!post)return json({error:'No authorised recent news post found'},404);
    // Server-only recipient lookup, paginated; do not leak title or body to lock screens.
    const all:string[]=[];
    for(let from=0;from<20000;from+=1000){
      const {data:page,error}=await db.rpc('news_push_tokens',{p_news_id:post.id}).range(from,from+999);
      if(error)return json({error:'Could not resolve audience'},503);
      all.push(...(page??[]).map((r:{token:string})=>r.token).filter(isToken));
      if(!page||page.length<1000)break;
    }
    const {error:claimError}=await db.from('news_push_claims').insert({news_id:post.id});
    if(claimError?.code==='23505')return json({ok:true,duplicate:true,recipients:0,sent:0});
    if(claimError)return json({error:'Could not claim notification'},503);
    tokens=all;
    title='SevenThree Hub News & Notices';
    message='A new notice is available in the app.';
    data={news:true};
  } else if (kind === 'match_result') {
    const eventId=String(body.event_id??'');
    if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId))return json({error:'Valid match ID required'},400);
    const since=new Date(Date.now()-15*60*1000).toISOString();
    const {data:publication,error:pubError}=await db.from('match_result_publications').select('event_id,published_by,claimed_at')
      .eq('event_id',eventId).eq('published_by',caller).gte('published_at',since).maybeSingle();
    if(pubError)return json({error:'Could not verify publication'},503);
    if(!publication||publication.claimed_at)return json({ok:true,recipients:0,sent:0});
    const {data:match,error:matchError}=await db.from('club_events').select('id,title,event_type,is_live,result_summary,individual_scores').eq('id',eventId).maybeSingle();
    if(matchError||!match||match.event_type!=='match'||match.is_live||(!match.result_summary?.trim()&&!match.individual_scores?.length))return json({error:'Published result unavailable'},404);
    const all:string[]=[];
    for(let from=0;from<20000;from+=1000){
      const {data:page,error}=await db.rpc('match_result_push_tokens',{p_event_id:eventId}).range(from,from+999);
      if(error)return json({error:'Could not resolve result subscribers'},503);
      all.push(...(page??[]).map((r:{token:string})=>r.token).filter(isToken));
      if(!page||page.length<1000)break;
    }
    const {data:claim,error:claimError}=await db.from('match_result_publications').update({claimed_at:new Date().toISOString()})
      .eq('event_id',eventId).eq('published_by',caller).is('claimed_at',null).select('event_id').maybeSingle();
    if(claimError)return json({error:'Could not claim result alert'},503);
    if(!claim)return json({ok:true,duplicate:true,recipients:0,sent:0});
    tokens=all;
    title='SevenThree Hub • Match result';
    message=clip(match.title+': the result is now available.',200);
    data={eventId,matchResult:true};
  } else if (kind === 'listing_comment') {
    // Only the author of a specific recent comment may request one alert.
    const commentId = String(body.comment_id ?? '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(commentId)) {
      return json({ error: 'Valid comment ID required' }, 400);
    }
    const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: comment, error: commentError } = await db
      .from('marketplace_comments')
      .select('id, listing_id, author_id')
      .eq('id', commentId)
      .eq('author_id', caller)
      .gte('created_at', since)
      .maybeSingle();
    if (commentError || !comment) return json({ error: 'No authorised recent comment found' }, 404);
    const { data: listing, error: listingError } = await db
      .from('marketplace_listings')
      .select('id, seller_id')
      .eq('id', comment.listing_id)
      .maybeSingle();
    if (listingError || !listing) return json({ error: 'Listing unavailable' }, 404);
    // Seller's own comments do not trigger an alert to themselves or other users.
    if (listing.seller_id === caller) return json({ ok: true, recipients: 0, sent: 0 });
    const seller = listing.seller_id;
    const { data: blocks, error: blockError } = await db.from('user_blocks')
      .select('blocker_id')
      .or(`and(blocker_id.eq.${caller},blocked_id.eq.${seller}),and(blocker_id.eq.${seller},blocked_id.eq.${caller})`)
      .limit(1);
    if (blockError) return json({ error: 'Could not verify notification permissions' }, 503);
    if (blocks?.length) return json({ ok: true, recipients: 0, sent: 0 });

    tokens = await tokensFor([seller], 'notify_marketplace');
    // Claim atomically before sending. A repeated or concurrent request is a no-op.
    // At-most-once attempts: a failed transport is not retried automatically.
    const { error: claimError } = await db.from('marketplace_comment_push_claims')
      .insert({ comment_id: comment.id });
    if (claimError?.code === '23505') return json({ ok: true, duplicate: true, recipients: 0, sent: 0 });
    if (claimError) return json({ error: 'Could not claim notification' }, 503);
    title = 'SevenThree Hub Marketplace';
    message = 'There is a new comment on one of your listings.';
    data = { listingId: listing.id };
  } else {
    return json({ error: 'Unknown notification type' }, 400);
  }

  // 3. Send via Expo, 100 at a time, and forget tokens Expo says are dead
  const unique = [...new Set(tokens)];
  let sent = 0;
  const dead: string[] = [];
  for (let i = 0; i < unique.length; i += 100) {
    const chunk = unique.slice(i, i + 100);
    try {
      const res = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(chunk.map((to) => ({ to, sound: 'default', title, body: message, data }))),
      });
      if (!res.ok) continue;
      const out = await res.json();
      (out.data ?? []).forEach((t: { status?: string; details?: { error?: string } }, idx: number) => {
        if (t.status === 'ok') sent++;
        else if (t.details?.error === 'DeviceNotRegistered') dead.push(chunk[idx]);
      });
    } catch (_e) {
      // carry on with the next batch
    }
  }
  if (dead.length > 0) {
    await db.from('profiles').update({ expo_push_token: null }).in('expo_push_token', dead);
  }

  return json({ ok: true, recipients: unique.length, sent });
});
