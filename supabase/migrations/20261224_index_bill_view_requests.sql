-- 24 Dec 2026 pre-launch check: index for the foreign key the Supabase advisor flagged. Applied to bill-split-app.
create index if not exists bill_view_requests_bill_idx on public.bill_view_requests (bill_id);
