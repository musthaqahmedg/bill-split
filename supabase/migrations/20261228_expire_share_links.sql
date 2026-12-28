-- 🔐 28 Dec: shared links (party invites, bill pay links) close by themselves.
-- Why: the link page shows the host's UPI ID and everyone's names and shares. It should not stay open forever.
-- Rule: a link gets a new secret code (so the old one stops working) when
--   • everything on it is paid and the last payment was 7+ days ago, or
--   • it is 90+ days old.
-- People inside the app are not affected; the host can share the new link from the app.

alter table public.parties add column if not exists share_link_closed_at timestamptz;
alter table public.bills   add column if not exists share_link_closed_at timestamptz;

create or replace function public.close_old_share_links()
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  update parties p
     set share_token = gen_random_uuid(), share_link_closed_at = now()
   where p.share_link_closed_at is null
     and ( p.created_at < now() - interval '90 days'
        or ( exists (select 1 from party_members m where m.party_id = p.id and coalesce(m.share, 0) > 0)
             and not exists (select 1 from party_members m where m.party_id = p.id and coalesce(m.share, 0) > 0 and m.paid_at is null)
             and (select max(m.paid_at) from party_members m where m.party_id = p.id) < now() - interval '7 days' ) );

  update bills b
     set share_token = gen_random_uuid(), share_link_closed_at = now()
   where b.share_link_closed_at is null
     and ( b.created_at < now() - interval '90 days'
        or ( exists (select 1 from bill_participants x where x.bill_id = b.id and coalesce(x.amount_due, 0) > 0)
             and not exists (select 1 from bill_participants x where x.bill_id = b.id and coalesce(x.amount_due, 0) > 0 and x.paid_at is null)
             and (select max(x.paid_at) from bill_participants x where x.bill_id = b.id) < now() - interval '7 days' ) );
end;
$$;

revoke all on function public.close_old_share_links() from public, anon, authenticated;

-- Runs every night at 03:10 India time (21:40 UTC)
select cron.unschedule('close-old-share-links') where exists (select 1 from cron.job where jobname = 'close-old-share-links');
select cron.schedule('close-old-share-links', '40 21 * * *', $$select public.close_old_share_links()$$);
