-- 📸 29 Dec: plan members can read their plan's photos (for short-lived signed links).
-- Next step (a few days later, once testers have the 29 Dec app update): make the bucket private:
--   update storage.buckets set public = false where id = 'party-photos';
drop policy if exists "party photos read by plan people" on storage.objects;
create policy "party photos read by plan people" on storage.objects
  for select to authenticated
  using (bucket_id = 'party-photos' and (select auth.uid()) in (select public.party_user_ids(((storage.foldername(name))[1])::uuid)));
