-- ⏰ 24 Dec 2026: friends can say they're running late (Squad "Late" pill). Applied to bill-split-app.
alter table public.party_members drop constraint if exists party_members_rsvp_check;
alter table public.party_members add constraint party_members_rsvp_check check (rsvp = any (array['in','out','maybe','late']));
-- rsvp_party(p_token, p_member, p_answer) now also accepts 'late' and posts "<name> is running late ⏰" in the chat.
