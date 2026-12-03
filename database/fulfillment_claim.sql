-- Atomic fulfillment claim. No external order submission is enabled by this migration.
alter table public.orders add column if not exists fulfillment_claimed_at timestamptz;
alter table public.orders add column if not exists printify_order_id text unique;
-- Server-only conditional update: claim only paid, previously unclaimed orders.
create or replace function public.claim_fulfillment(p_order_id uuid)
returns boolean language sql security invoker set search_path = '' as $$
 with claimed as (
 update public.orders set fulfillment_claimed_at=now()
 where id=p_order_id and status='paid' and fulfillment_claimed_at is null and printify_order_id is null
 returning id
 ) select exists(select 1 from claimed);
$$;
revoke all on function public.claim_fulfillment(uuid) from public, anon, authenticated;
grant execute on function public.claim_fulfillment(uuid) to service_role;
