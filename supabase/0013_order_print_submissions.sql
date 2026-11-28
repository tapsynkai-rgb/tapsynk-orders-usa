begin;

create table if not exists public.order_print_submissions (
  order_id uuid primary key references public.orders(id) on delete cascade,
  design jsonb not null check (jsonb_typeof(design) = 'object' and octet_length(design::text) <= 2048),
  photo_path text,
  logo_path text,
  updated_at timestamptz not null default now(),
  check (photo_path is null or split_part(photo_path, '/', 1) = order_id::text),
  check (logo_path is null or split_part(logo_path, '/', 1) = order_id::text)
);

alter table public.order_print_submissions enable row level security;
revoke all on public.order_print_submissions from public, anon, authenticated;
grant select, insert, update on public.order_print_submissions to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('order-print-assets', 'order-print-assets', false, 2000000, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.submit_order_print(
  p_order_id uuid, p_user_id uuid, p_version integer, p_design jsonb, p_photo_path text, p_logo_path text
)
returns integer
language plpgsql security invoker set search_path = ''
as $function$
declare
  order_row public.orders%rowtype;
begin
  select * into order_row from public.orders
  where id = p_order_id and user_id = p_user_id and company_id is null for update;
  if not found then
    raise exception 'Order unavailable' using errcode = 'P0002';
  end if;
  if order_row.fulfillment_status <> 'processing' or order_row.card_printed then
    raise exception 'Order is already in fulfillment' using errcode = '55000';
  end if;
  if order_row.fulfillment_version is distinct from p_version then
    raise exception 'The order has changed' using errcode = '40001';
  end if;

  insert into public.order_print_submissions (order_id, design, photo_path, logo_path)
  values (p_order_id, p_design, p_photo_path, p_logo_path)
  on conflict (order_id) do update
  set design = excluded.design, photo_path = excluded.photo_path, logo_path = excluded.logo_path, updated_at = now();

  update public.orders set fulfillment_version = fulfillment_version + 1 where id = p_order_id;
  return order_row.fulfillment_version + 1;
end;
$function$;

revoke all on function public.submit_order_print(uuid, uuid, integer, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.submit_order_print(uuid, uuid, integer, jsonb, text, text) to service_role;
notify pgrst, 'reload schema';

commit;
