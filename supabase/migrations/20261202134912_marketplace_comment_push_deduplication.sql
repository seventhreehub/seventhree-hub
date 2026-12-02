-- Only the trusted notification service can claim a comment for push delivery.
create table public.marketplace_comment_push_claims (
  comment_id uuid primary key references public.marketplace_comments(id) on delete cascade,
  claimed_at timestamptz not null default now()
);
alter table public.marketplace_comment_push_claims enable row level security;
revoke all on table public.marketplace_comment_push_claims from public, anon, authenticated, service_role;
grant insert on table public.marketplace_comment_push_claims to service_role;
-- The service must check both directions of a block before sending.
grant select on table public.user_blocks to service_role;