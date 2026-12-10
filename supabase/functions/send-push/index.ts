// SevenThree Hub: sends push notifications on behalf of signed-in members.
// The phone never sees anyone else's push token. This function checks who is
// asking, works out who should be told, and talks to Expo's push service.
// Phase 3 candidate. Deploy only with the club push claims migration.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const isToken = (t: unknown): t is string =>
  typeof t === 'string' && /^Expo(nent)?PushToken\[.+\]$/.test(t);

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + '…' : s);

const isId = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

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
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Bad request' }, 400);
  } catch {
    return json({ error: 'Bad request' }, 400);
  }

  // Use the same permission functions as RLS, with the caller's JWT.
  const hasPerm = async (permission: string, clubId: string | null = null, league: string | null = null) => {
    const { data } = await userClient.rpc('has_permission', { p_perm: permission, p_club: clubId, p_league: league });
    return data === true;
  };
  const leadsClub = async (clubId: string) => {
    const { data } = await userClient.rpc('has_club_role', {
      target_club: clubId,
      required_roles: ['club_secretary', 'manager'],
    });
    return data === true;
  };
  const clubTokens = async (clubId: string, roles: string[] | null) => {
    const tokens: string[] = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await db.rpc('club_push_tokens', {
        p_club_id: clubId, p_caller: caller, p_roles: roles,
      }).order('token').range(offset, offset + 999);
      if (error) return null;
      tokens.push(...(data ?? []).map((row: { token: string }) => row.token).filter(isToken));
      if (!data || data.length < 1000) return tokens;
    }
  };

  let title = '';
  let message = '';
  let data: Record<string, unknown> = {};
  let tokens: string[] = [];
  let availabilityOpened = false;

  const kind = String(body.kind ?? '');

  if (kind === 'announcement') {
    const clubId = String(body.club_id ?? '');
    const announcementId = String(body.announcement_id ?? '');
    if (!isId(clubId) || (announcementId && !isId(announcementId))) {
      return json({ error: 'Valid club and announcement IDs required' }, 400);
    }
    const [leader, granted] = await Promise.all([leadsClub(clubId), hasPerm('send_notifications', clubId)]);
    if (!leader && !granted) return json({ error: 'Not allowed' }, 403);

    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const recent = db.from('club_announcements').select('id, target_roles')
      .eq('club_id', clubId).eq('author_id', caller).gte('created_at', since);
    // Existing clients omit the ID. Keep their latest-post flow during rollout,
    // using the same claim as clients that identify the saved post explicitly.
    const { data: ann, error } = await (announcementId
      ? recent.eq('id', announcementId).maybeSingle()
      : recent.order('created_at', { ascending: false }).order('id', { ascending: false }).limit(1).maybeSingle());
    if (error) return json({ error: 'Could not verify announcement' }, 503);
    if (!ann) return json({ error: 'No authorised recent announcement found' }, 404);

    const audience = await clubTokens(clubId, ann.target_roles);
    if (!audience) return json({ error: 'Could not resolve audience' }, 503);
    const { error: claimError } = await db.from('club_announcement_push_claims').insert({ announcement_id: ann.id });
    if (claimError?.code === '23505') return json({ ok: true, duplicate: true, recipients: 0, sent: 0 });
    if (claimError) return json({ error: 'Could not claim notification' }, 503);

    tokens = audience;
    title = 'SevenThree Hub • Club announcement';
    message = 'A new club announcement is available in the app.';
    data = { clubId };
  } else if (kind === 'event') {
    const eventId = String(body.event_id ?? '');
    const clubId = String(body.club_id ?? '');
    if (!isId(eventId) || !isId(clubId)) return json({ error: 'Valid event and club IDs required' }, 400);

    const { data: ev, error } = await db.from('club_events')
      .select('club_id, participating_club_ids, competition').eq('id', eventId).maybeSingle();
    if (error) return json({ error: 'Could not verify event' }, 503);
    if (!ev) return json({ error: 'Event not found' }, 404);
    if (ev.club_id !== clubId && !ev.participating_club_ids.includes(clubId)) {
      return json({ error: 'That club is not part of this event' }, 400);
    }

    const allowed = await Promise.all([
      leadsClub(clubId),
      hasPerm('send_notifications', clubId),
      hasPerm('manage_fixtures', ev.club_id, ev.competition),
    ]);
    if (!allowed.some(Boolean)) return json({ error: 'Not allowed' }, 403);

    const audience = await clubTokens(clubId, null);
    if (!audience) return json({ error: 'Could not resolve audience' }, 503);

    const { data: claim, error: claimError } = await db.rpc('open_club_event_availability', {
      p_event_id: eventId, p_club_id: clubId,
    });
    if (claimError) return json({ error: 'Could not open availability' }, 503);
    if (claim === 'duplicate') {
      return json({ ok: true, duplicate: true, availability_opened: true, recipients: 0, sent: 0 });
    }
    if (claim !== 'opened') return json({ error: 'Event unavailable' }, 404);

    availabilityOpened = true;
    tokens = audience;
    title = 'SevenThree Hub • Club availability';
    message = 'Open the app to respond to your club’s availability request.';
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
  } else if (kind === 'championship') {
    const editionId = String(body.edition_id ?? '');
    const noticeKind = String(body.notice_kind ?? '');
    const content: Record<string, string> = {
      live: 'Live scoring has started.',
      schedule: 'The schedule has changed.',
      result: 'Official results are available.',
      qualification: 'A qualification decision has been confirmed.',
      winners: 'The championship classifications are available.',
    };
    if (!isId(editionId) || !Object.hasOwn(content, noticeKind)) return json({ error: 'Invalid championship alert' }, 400);
    const since = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: notice, error: noticeError } = await db.from('championship_notifications').select('id')
      .eq('edition_id', editionId).eq('actor_id', caller).eq('kind', noticeKind).is('claimed_at', null)
      .gte('created_at', since).order('created_at', { ascending:false }).limit(1).maybeSingle();
    if (noticeError) return json({ error: 'Could not verify championship update' }, 503);
    if (!notice) return json({ ok:true, recipients:0, sent:0 });
    const all: string[] = [];
    for (let offset = 0; offset < 20000; offset += 1000) {
      const { data: batch, error } = await db.rpc('championship_notification_tokens', { p_notice:notice.id })
        .range(offset, offset + 999);
      if (error) return json({ error: 'Could not resolve championship subscribers' }, 503);
      all.push(...(batch ?? []).map((row: { token: string }) => row.token).filter(isToken));
      if (!batch || batch.length < 1000) break;
    }
    const { data: claim, error: claimError } = await db.from('championship_notifications')
      .update({ claimed_at:new Date().toISOString() }).eq('id',notice.id).is('claimed_at',null).select('id').maybeSingle();
    if (claimError) return json({ error: 'Could not claim championship alert' }, 503);
    if (!claim) return json({ ok:true, duplicate:true, recipients:0, sent:0 });
    tokens = all;
    title = 'SevenThree Hub • Championship update';
    message = content[noticeKind];
    data = { championshipId:editionId };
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

    const { data: sellerProfile, error: tokenError } = await db.from('profiles')
      .select('expo_push_token').eq('id', seller)
      .or('notify_marketplace.is.null,notify_marketplace.eq.true').maybeSingle();
    if (tokenError) return json({ error: 'Could not resolve recipient' }, 503);
    tokens = isToken(sellerProfile?.expo_push_token) ? [sellerProfile.expo_push_token] : [];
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
        signal: AbortSignal.timeout(10000),
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify(chunk.map((to) => ({ to, sound: 'default', title, body: message, data }))),
      });
      if (!res.ok) continue;
      const out = await res.json();
      if (!Array.isArray(out.data) || out.data.length !== chunk.length) continue;
      out.data.forEach((t: { status?: string; details?: { error?: string } } | null, idx: number) => {
        if (t?.status === 'ok') sent++;
        else if (t?.details?.error === 'DeviceNotRegistered') dead.push(chunk[idx]);
      });
    } catch (_e) {
      // carry on with the next batch
    }
  }
  if (dead.length > 0) {
    await db.from('profiles').update({ expo_push_token: null }).in('expo_push_token', dead);
  }

  return json({ ok: true, recipients: unique.length, sent, ...(availabilityOpened ? { availability_opened: true } : {}) });
});
