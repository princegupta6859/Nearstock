-- ============================================================
-- NearStock Request Matching Trigger
-- Automatically matches sellers when a request is submitted
-- and notifies them.
-- ============================================================

-- Function: match and notify sellers when a request is created
create or replace function public.handle_new_request()
returns trigger as $$
declare
  matched_count integer := 0;
  recipient record;
  default_expiry_minutes integer;
begin
  -- Only process on INSERT
  if TG_OP = 'INSERT' then
    -- Get default expiry from settings if expires_at wasn't provided
    if new.expires_at is null then
      default_expiry_minutes := (public.get_setting('request_expiry_minutes', '30')::text)::int;
      update public.product_requests
      set expires_at = now() + (default_expiry_minutes || ' minutes')::interval
      where id = new.id;
    end if;

    -- Find matching sellers
    for recipient in
      select * from public.match_sellers_for_request(new.id)
    loop
      -- Create recipient record
      insert into public.request_recipients (request_id, seller_id, distance_km)
      values (new.id, recipient.seller_id, recipient.distance_km)
      on conflict (request_id, seller_id) do nothing;

      -- Notify the seller's owner
      insert into public.notifications (
        user_id, title, message, notification_type, related_request_id
      )
      select
        sb.owner_id,
        'New product request nearby',
        'A customer near you is looking for "' || new.product_name || '". Respond before it expires.',
        'new_request',
        new.id
      from public.seller_businesses sb
      where sb.id = recipient.seller_id;

      matched_count := matched_count + 1;
    end loop;

    -- Update request status
    if matched_count > 0 then
      update public.product_requests
      set status = 'sent_to_sellers'
      where id = new.id;
    else
      -- No sellers found - keep as submitted so buyer can expand radius
      update public.product_requests
      set status = 'submitted'
      where id = new.id;
    end if;
  end if;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_request_created
  after insert on public.product_requests
  for each row execute function public.handle_new_request();

-- Function: update request status when a seller responds
create or replace function public.handle_seller_response()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    -- Mark the recipient as responded
    update public.request_recipients
    set
      response_status = case
        when new.response_type = 'alternative' then 'alternative_offered'::recipient_response_status
        else 'offer_received'::recipient_response_status
      end,
      responded_at = now()
    where request_id = new.request_id
      and seller_id = new.seller_id;

    -- Notify the buyer
    insert into public.notifications (
      user_id, title, message, notification_type, related_request_id
    )
    select
      pr.buyer_id,
      case
        when new.response_type = 'alternative' then 'Alternative product offered'
        else 'New offer received'
      end,
      case
        when new.response_type = 'alternative'
        then 'A seller suggested an alternative for your request "' || pr.product_name || '".'
        else 'A seller has responded with availability for "' || pr.product_name || '".'
      end,
      'new_offer',
      pr.id
    from public.product_requests pr
    where pr.id = new.request_id;

    -- Update request status to responding/offers_received if still active
    update public.product_requests
    set status = case
      when status in ('submitted', 'sent_to_sellers') then 'responding'::request_status
      else status
    end
    where id = new.request_id
      and status in ('submitted', 'sent_to_sellers');
  end if;

  return new;
end;
$$ language plpgsql security definer;

create trigger on_seller_response_created
  after insert on public.seller_responses
  for each row execute function public.handle_seller_response();

-- Function: update request status when buyer cancels
create or replace function public.handle_request_cancellation()
returns trigger as $$
begin
  if new.status = 'cancelled' and old.status != 'cancelled' then
    -- Notify sellers who received the request
    insert into public.notifications (
      user_id, title, message, notification_type, related_request_id
    )
    select
      sb.owner_id,
      'Request cancelled',
      'The buyer cancelled the request for "' || new.product_name || '".',
      'request_cancelled',
      new.id
    from public.request_recipients rr
    join public.seller_businesses sb on sb.id = rr.seller_id
    where rr.request_id = new.id
      and rr.response_status = 'pending';
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_request_cancelled
  after update on public.product_requests
  for each row execute function public.handle_request_cancellation();