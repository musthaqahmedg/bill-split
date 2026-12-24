-- 🚫 Block someone: their chat messages are hidden for you, you stop being friends,
-- and neither of you can send a friend request again (until you unblock in Profile).
create table if not exists public.user_blocks (
  id uuid primary key default gen_random_uuid(),
  blocker uuid not null default auth.uid() references auth.users(id) on delete cascade,
  blocked_user uuid references auth.users(id) on delete cascade,      -- a W8UP user
  blocked_member uuid references public.party_members(id) on delete cascade, -- a guest with no account (one plan)
  blocked_name text,
  created_at timestamptz not null default now(),
  check (blocked_user is not null or blocked_member is not null)
);
create unique index if not exists user_blocks_user_uq on public.user_blocks (blocker, blocked_user) where blocked_user is not null;
create unique index if not exists user_blocks_member_uq on public.user_blocks (blocker, blocked_member) where blocked_member is not null;
create index if not exists user_blocks_blocked_user_idx on public.user_blocks (blocked_user);
create index if not exists user_blocks_blocked_member_idx on public.user_blocks (blocked_member);

alter table public.user_blocks enable row level security;
create policy "blocks read own" on public.user_blocks for select to authenticated using (blocker = (select auth.uid()));
create policy "blocks delete own" on public.user_blocks for delete to authenticated using (blocker = (select auth.uid()));

create or replace function public.is_blocked_between(a uuid, b uuid)
returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from user_blocks where (blocker = a and blocked_user = b) or (blocker = b and blocked_user = a));
$$;
revoke all on function public.is_blocked_between(uuid, uuid) from public, anon, authenticated;

-- Block whoever sent this chat message
create or replace function public.block_message_sender(p_message uuid)
returns text language plpgsql security definer set search_path to 'public' as $$
declare
  v_uid uuid := auth.uid();
  v_msg record;
  v_target uuid;
begin
  if v_uid is null then raise exception 'sign in to block'; end if;
  select m.member_id, m.party_id, m.sender_name, p.created_by into v_msg
  from party_messages m join parties p on p.id = m.party_id where m.id = p_message;
  if not found or v_msg.member_id is null then raise exception 'message not found'; end if;
  if v_msg.created_by is distinct from v_uid and not exists (
    select 1 from party_members pm where pm.party_id = v_msg.party_id and public.member_user_id(pm.id) = v_uid
  ) then raise exception 'not in this plan'; end if;

  v_target := public.member_user_id(v_msg.member_id);
  if v_target = v_uid then raise exception 'That''s you 😄'; end if;

  if v_target is not null then
    insert into user_blocks (blocker, blocked_user, blocked_name) values (v_uid, v_target, coalesce(public.display_name(v_target), v_msg.sender_name))
    on conflict do nothing;
    delete from friendships where least(requester, addressee) = least(v_target, v_uid) and greatest(requester, addressee) = greatest(v_target, v_uid);
  else
    insert into user_blocks (blocker, blocked_member, blocked_name) values (v_uid, v_msg.member_id, v_msg.sender_name)
    on conflict do nothing;
  end if;
  return v_msg.sender_name;
end $$;

-- The members of this plan whose messages I don't want to see
create or replace function public.my_blocked_members(p_party uuid)
returns setof uuid language sql stable security definer set search_path to 'public' as $$
  select pm.id from party_members pm
  where pm.party_id = p_party and auth.uid() is not null and (
    exists (select 1 from user_blocks b where b.blocker = auth.uid() and b.blocked_member = pm.id)
    or exists (select 1 from user_blocks b where b.blocker = auth.uid() and b.blocked_user is not null and b.blocked_user = public.member_user_id(pm.id))
  );
$$;

revoke all on function public.block_message_sender(uuid) from public, anon;
grant execute on function public.block_message_sender(uuid) to authenticated;
revoke all on function public.my_blocked_members(uuid) from public, anon;
grant execute on function public.my_blocked_members(uuid) to authenticated;

-- No friend requests either way while one person has blocked the other
create or replace function public.friendships_block_guard()
returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  if public.is_blocked_between(new.requester, new.addressee) then
    raise exception 'You can''t connect with this person';
  end if;
  return new;
end $$;
drop trigger if exists friendships_block_guard on public.friendships;
create trigger friendships_block_guard before insert or update on public.friendships
  for each row execute function public.friendships_block_guard();
