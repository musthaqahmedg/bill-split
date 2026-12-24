-- 🚩 Report a chat message: lands in the team's bug list (Help → Bug reports) as kind 'report'.
alter table public.feedback drop constraint feedback_kind_check;
alter table public.feedback add constraint feedback_kind_check check (kind = any (array['bug','idea','love','report']));

create or replace function public.report_message(p_message uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_msg record;
  v_reason text := lower(coalesce(p_reason, 'other'));
begin
  if v_uid is null then raise exception 'sign in to report'; end if;
  if v_reason not in ('harassment','spam','sexual','child_safety','violence','other') then v_reason := 'other'; end if;

  select m.id, m.party_id, m.sender_name, m.body, p.title, p.created_by
    into v_msg
  from party_messages m join parties p on p.id = m.party_id
  where m.id = p_message;
  if not found then raise exception 'message not found'; end if;

  -- only people in that plan can report its messages
  if v_msg.created_by is distinct from v_uid and not exists (
    select 1 from party_members pm where pm.party_id = v_msg.party_id and public.member_user_id(pm.id) = v_uid
  ) then raise exception 'not in this plan'; end if;

  -- one report per person per message
  if exists (select 1 from feedback f where f.user_id = v_uid and f.kind = 'report' and f.screen = 'chat:' || p_message) then return; end if;

  insert into feedback (user_id, kind, message, screen, severity)
  values (
    v_uid, 'report',
    left(format('🚩 %s · from %s in "%s": %s', v_reason, coalesce(v_msg.sender_name, '?'), coalesce(v_msg.title, 'a plan'), coalesce(v_msg.body, '')), 2000),
    'chat:' || p_message,
    case when v_reason in ('child_safety','sexual','violence') then 'blocker' else 'major' end
  );
end;
$$;

revoke all on function public.report_message(uuid, text) from public, anon;
grant execute on function public.report_message(uuid, text) to authenticated;
