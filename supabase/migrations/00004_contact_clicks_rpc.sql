-- ============================================================
-- Contact click tracking RPC
-- ============================================================

create or replace function public.increment_contact_clicks(response_id uuid)
returns integer as $$
declare
  new_count integer;
begin
  update public.seller_responses
  set contact_clicks = contact_clicks + 1
  where id = response_id
  returning contact_clicks into new_count;

  return coalesce(new_count, 0);
end;
$$ language plpgsql security definer;

grant execute on function public.increment_contact_clicks(uuid) to authenticated;