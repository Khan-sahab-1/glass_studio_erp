-- =====================================================================
--  GlassStudio CRM  ·  Supabase database schema
--  Run this once in Supabase → SQL Editor → New query → Run.
--  Safe to run again: it only creates what is missing / replaces functions.
-- =====================================================================


-- ---------- Team members (who may use the CRM) ----------
create table if not exists public.members (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'staff' check (role in ('owner','staff')),
  created_at timestamptz not null default now()
);

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid() and role = 'owner');
$$;

-- ---------- Leads ----------
create table if not exists public.leads (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(trim(name)) > 0),
  company     text not null default '',
  phone       text not null default '',
  email       text not null default '',
  city        text not null default '',
  source      text not null default '',
  requirement text not null default '',
  value       numeric(14,2) not null default 0,
  status      text not null default 'New Lead'
              check (status in ('New Lead','Contacted','Follow-up','Meeting','Partner')),
  follow_up   date,
  address     text not null default '',
  notes       text not null default '',
  sample      boolean not null default false,
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists leads_status_idx    on public.leads (status);
create index if not exists leads_follow_up_idx on public.leads (follow_up);

-- ---------- Lead activity (calls, notes, status changes) ----------
create table if not exists public.lead_activity (
  id         uuid primary key default gen_random_uuid(),
  lead_id    uuid not null references public.leads(id) on delete cascade,
  kind       text not null default 'note' check (kind in ('note','status','call','created','quote','invoice','proforma')),
  body       text not null,
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists lead_activity_lead_idx on public.lead_activity (lead_id, created_at desc);
alter table public.lead_activity drop constraint if exists lead_activity_kind_check;
alter table public.lead_activity add constraint lead_activity_kind_check check (kind in ('note','status','call','created','quote','invoice','proforma'));

-- ---------- Quotations ----------
create table if not exists public.quotations (
  id             uuid primary key default gen_random_uuid(),
  no             text not null unique,
  lead_id        uuid references public.leads(id) on delete set null,
  subject        text not null default '',
  client_name    text not null default '',
  client_company text not null default '',
  client_phone   text not null default '',
  client_email   text not null default '',
  client_address text not null default '',
  client_gstin   text not null default '',
  date           date not null default current_date,
  valid_till     date,
  unit           text not null default 'ft'   check (unit in ('ft','in','mm')),
  gst_mode       text not null default 'cgst' check (gst_mode in ('cgst','igst','none')),
  discount_type  text not null default 'pct'  check (discount_type in ('pct','flat')),
  discount       numeric(14,2) not null default 0,
  terms          text not null default '',
  notes          text not null default '',
  status         text not null default 'Draft' check (status in ('Draft','Sent','Accepted','Rejected')),
  total          numeric(14,2) not null default 0,
  sample         boolean not null default false,
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists quotations_lead_idx on public.quotations (lead_id);
create index if not exists quotations_date_idx on public.quotations (date desc);
alter table public.quotations drop constraint if exists quotations_unit_check;
alter table public.quotations add constraint quotations_unit_check check (unit in ('ft','in','mm'));

create table if not exists public.quotation_items (
  id           uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  position     int  not null default 0,
  description  text not null default '',
  kind         text not null default 'area' check (kind in ('area','rft','running','nos')),
  w            numeric(12,2),
  h            numeric(12,2),
  qty          numeric(12,2) not null default 0,
  rate         numeric(14,2) not null default 0
);
create index if not exists quotation_items_q_idx on public.quotation_items (quotation_id, position);
alter table public.quotation_items drop constraint if exists quotation_items_kind_check;
alter table public.quotation_items add constraint quotation_items_kind_check check (kind in ('area','rft','running','nos'));

-- ---------- Invoices ----------
create table if not exists public.invoices (
  id             uuid primary key default gen_random_uuid(),
  no             text not null unique,
  lead_id        uuid references public.leads(id) on delete set null,
  quote_id       uuid references public.quotations(id) on delete set null,
  subject        text not null default '',
  client_name    text not null default '',
  client_company text not null default '',
  client_phone   text not null default '',
  client_email   text not null default '',
  client_address text not null default '',
  client_gstin   text not null default '',
  date           date not null default current_date,
  due_date       date,
  unit           text not null default 'ft'   check (unit in ('ft','in','mm')),
  gst_mode       text not null default 'cgst' check (gst_mode in ('cgst','igst','none')),
  discount_type  text not null default 'pct'  check (discount_type in ('pct','flat')),
  discount       numeric(14,2) not null default 0,
  terms          text not null default '',
  notes          text not null default '',
  status         text not null default 'Draft' check (status in ('Draft','Sent','Unpaid','Paid','Partially Paid','Cancelled')),
  total          numeric(14,2) not null default 0,
  sample         boolean not null default false,
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists invoices_lead_idx  on public.invoices (lead_id);
create index if not exists invoices_quote_idx on public.invoices (quote_id);
create index if not exists invoices_date_idx  on public.invoices (date desc);
alter table public.invoices drop constraint if exists invoices_unit_check;
alter table public.invoices add constraint invoices_unit_check check (unit in ('ft','in','mm'));

create table if not exists public.invoice_items (
  id           uuid primary key default gen_random_uuid(),
  invoice_id   uuid not null references public.invoices(id) on delete cascade,
  position     int  not null default 0,
  description  text not null default '',
  kind         text not null default 'area' check (kind in ('area','rft','running','nos')),
  w            numeric(12,2),
  h            numeric(12,2),
  qty          numeric(12,2) not null default 0,
  rate         numeric(14,2) not null default 0
);
create index if not exists invoice_items_inv_idx on public.invoice_items (invoice_id, position);
alter table public.invoice_items drop constraint if exists invoice_items_kind_check;
alter table public.invoice_items add constraint invoice_items_kind_check check (kind in ('area','rft','running','nos'));

-- ---------- Proforma Invoices ----------
create table if not exists public.proforma_invoices (
  id             uuid primary key default gen_random_uuid(),
  no             text not null unique,
  lead_id        uuid references public.leads(id) on delete set null,
  quote_id       uuid references public.quotations(id) on delete set null,
  subject        text not null default '',
  client_name    text not null default '',
  client_company text not null default '',
  client_phone   text not null default '',
  client_email   text not null default '',
  client_address text not null default '',
  client_gstin   text not null default '',
  ship_company   text not null default '',
  ship_address   text not null default '',
  ship_phone     text not null default '',
  date           date not null default current_date,
  valid_till     date,
  unit           text not null default 'ft'   check (unit in ('ft','in','mm')),
  gst_mode       text not null default 'cgst' check (gst_mode in ('cgst','igst','none')),
  transport      numeric(14,2) not null default 0,
  discount_type  text not null default 'pct'  check (discount_type in ('pct','flat')),
  discount       numeric(14,2) not null default 0,
  terms          text not null default '',
  notes          text not null default '',
  status         text not null default 'Draft' check (status in ('Draft','Sent','Confirmed','Advance Received','Converted','Cancelled')),
  total          numeric(14,2) not null default 0,
  sample         boolean not null default false,
  created_by     uuid default auth.uid() references auth.users(id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists proforma_invoices_lead_idx  on public.proforma_invoices (lead_id);
create index if not exists proforma_invoices_quote_idx on public.proforma_invoices (quote_id);
create index if not exists proforma_invoices_date_idx  on public.proforma_invoices (date desc);

create table if not exists public.proforma_invoice_items (
  id           uuid primary key default gen_random_uuid(),
  proforma_id  uuid not null references public.proforma_invoices(id) on delete cascade,
  position     int  not null default 0,
  description  text not null default '',
  kind         text not null default 'area' check (kind in ('area','rft','running','nos')),
  actual_w     numeric(12,2),
  actual_h     numeric(12,2),
  w            numeric(12,2),
  h            numeric(12,2),
  qty          numeric(12,2) not null default 0,
  rate         numeric(14,2) not null default 0
);
create index if not exists proforma_invoice_items_pi_idx on public.proforma_invoice_items (proforma_id, position);
alter table public.proforma_invoice_items drop constraint if exists proforma_invoice_items_kind_check;
alter table public.proforma_invoice_items add constraint proforma_invoice_items_kind_check check (kind in ('area','rft','running','nos'));

-- ---------- Settings (one row: business profile, bank, rate list) ----------
create table if not exists public.settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- ---------- updated_at triggers ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;

drop trigger if exists leads_touch on public.leads;
create trigger leads_touch before update on public.leads for each row execute function public.touch_updated_at();
drop trigger if exists quotations_touch on public.quotations;
create trigger quotations_touch before update on public.quotations for each row execute function public.touch_updated_at();
drop trigger if exists invoices_touch on public.invoices;
create trigger invoices_touch before update on public.invoices for each row execute function public.touch_updated_at();
drop trigger if exists proforma_touch on public.proforma_invoices;
create trigger proforma_touch before update on public.proforma_invoices for each row execute function public.touch_updated_at();
drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings for each row execute function public.touch_updated_at();

-- ---------- Row Level Security: only team members can read or write ----------
alter table public.members         enable row level security;
alter table public.leads           enable row level security;
alter table public.lead_activity   enable row level security;
alter table public.quotations      enable row level security;
alter table public.quotation_items enable row level security;
alter table public.invoices        enable row level security;
alter table public.invoice_items   enable row level security;
alter table public.proforma_invoices      enable row level security;
alter table public.proforma_invoice_items enable row level security;
alter table public.settings        enable row level security;

drop policy if exists "members read team"  on public.members;
create policy "members read team" on public.members for select to authenticated using (public.is_member());

drop policy if exists "team full access" on public.leads;
create policy "team full access" on public.leads for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.lead_activity;
create policy "team full access" on public.lead_activity for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.quotations;
create policy "team full access" on public.quotations for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.quotation_items;
create policy "team full access" on public.quotation_items for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.invoices;
create policy "team full access" on public.invoices for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.invoice_items;
create policy "team full access" on public.invoice_items for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.proforma_invoices;
create policy "team full access" on public.proforma_invoices for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.proforma_invoice_items;
create policy "team full access" on public.proforma_invoice_items for all to authenticated using (public.is_member()) with check (public.is_member());
drop policy if exists "team full access" on public.settings;
create policy "team full access" on public.settings for all to authenticated using (public.is_member()) with check (public.is_member());

-- ---------- Save a quotation and its items in one transaction ----------
create or replace function public.save_quotation(p jsonb, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce(nullif(p->>'id','')::uuid, gen_random_uuid());
begin
  if not public.is_member() then
    raise exception 'You are not on the GlassStudio team.' using errcode = '42501';
  end if;

  insert into public.quotations as q (
    id, no, lead_id, subject, client_name, client_company, client_phone, client_email, client_address, client_gstin,
    date, valid_till, unit, gst_mode, discount_type, discount, terms, notes, status, total, sample)
  values (
    v_id, p->>'no', nullif(p->>'lead_id','')::uuid, coalesce(p->>'subject',''),
    coalesce(p->>'client_name',''), coalesce(p->>'client_company',''), coalesce(p->>'client_phone',''),
    coalesce(p->>'client_email',''), coalesce(p->>'client_address',''), coalesce(p->>'client_gstin',''),
    coalesce(nullif(p->>'date','')::date, current_date), nullif(p->>'valid_till','')::date,
    coalesce(nullif(p->>'unit',''),'ft'), coalesce(nullif(p->>'gst_mode',''),'cgst'), coalesce(nullif(p->>'discount_type',''),'pct'),
    coalesce(nullif(p->>'discount','')::numeric,0), coalesce(p->>'terms',''), coalesce(p->>'notes',''),
    coalesce(nullif(p->>'status',''),'Draft'), coalesce(nullif(p->>'total','')::numeric,0), coalesce((p->>'sample')::boolean,false))
  on conflict (id) do update set
    no = excluded.no, lead_id = excluded.lead_id, subject = excluded.subject,
    client_name = excluded.client_name, client_company = excluded.client_company, client_phone = excluded.client_phone,
    client_email = excluded.client_email, client_address = excluded.client_address, client_gstin = excluded.client_gstin,
    date = excluded.date, valid_till = excluded.valid_till, unit = excluded.unit, gst_mode = excluded.gst_mode,
    discount_type = excluded.discount_type, discount = excluded.discount, terms = excluded.terms, notes = excluded.notes,
    status = excluded.status, total = excluded.total;

  delete from public.quotation_items where quotation_id = v_id;

  insert into public.quotation_items (quotation_id, position, description, kind, w, h, qty, rate)
  select v_id, (t.ord - 1)::int,
         coalesce(t.e->>'desc',''), coalesce(nullif(t.e->>'kind',''),'area'),
         nullif(t.e->>'w','')::numeric, nullif(t.e->>'h','')::numeric,
         coalesce(nullif(t.e->>'qty','')::numeric,0), coalesce(nullif(t.e->>'rate','')::numeric,0)
  from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) with ordinality as t(e, ord);

  return v_id;
end $$;

-- ---------- Save an invoice and its items in one transaction ----------
create or replace function public.save_invoice(p jsonb, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce(nullif(p->>'id','')::uuid, gen_random_uuid());
begin
  if not public.is_member() then
    raise exception 'You are not on the GlassStudio team.' using errcode = '42501';
  end if;

  insert into public.invoices as inv (
    id, no, lead_id, quote_id, subject, client_name, client_company, client_phone, client_email, client_address, client_gstin,
    date, due_date, unit, gst_mode, discount_type, discount, terms, notes, status, total, sample)
  values (
    v_id, p->>'no', nullif(p->>'lead_id','')::uuid, nullif(p->>'quote_id','')::uuid, coalesce(p->>'subject',''),
    coalesce(p->>'client_name',''), coalesce(p->>'client_company',''), coalesce(p->>'client_phone',''),
    coalesce(p->>'client_email',''), coalesce(p->>'client_address',''), coalesce(p->>'client_gstin',''),
    coalesce(nullif(p->>'date','')::date, current_date), nullif(p->>'due_date','')::date,
    coalesce(nullif(p->>'unit',''),'ft'), coalesce(nullif(p->>'gst_mode',''),'cgst'), coalesce(nullif(p->>'discount_type',''),'pct'),
    coalesce(nullif(p->>'discount','')::numeric,0), coalesce(p->>'terms',''), coalesce(p->>'notes',''),
    coalesce(nullif(p->>'status',''),'Draft'), coalesce(nullif(p->>'total','')::numeric,0), coalesce((p->>'sample')::boolean,false))
  on conflict (id) do update set
    no = excluded.no, lead_id = excluded.lead_id, quote_id = excluded.quote_id, subject = excluded.subject,
    client_name = excluded.client_name, client_company = excluded.client_company, client_phone = excluded.client_phone,
    client_email = excluded.client_email, client_address = excluded.client_address, client_gstin = excluded.client_gstin,
    date = excluded.date, due_date = excluded.due_date, unit = excluded.unit, gst_mode = excluded.gst_mode,
    discount_type = excluded.discount_type, discount = excluded.discount, terms = excluded.terms, notes = excluded.notes,
    status = excluded.status, total = excluded.total;

  delete from public.invoice_items where invoice_id = v_id;

  insert into public.invoice_items (invoice_id, position, description, kind, w, h, qty, rate)
  select v_id, (t.ord - 1)::int,
         coalesce(t.e->>'desc',''), coalesce(nullif(t.e->>'kind',''),'area'),
         nullif(t.e->>'w','')::numeric, nullif(t.e->>'h','')::numeric,
         coalesce(nullif(t.e->>'qty','')::numeric,0), coalesce(nullif(t.e->>'rate','')::numeric,0)
  from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) with ordinality as t(e, ord);

  return v_id;
end $$;

-- ---------- Save a proforma invoice and its items in one transaction ----------
create or replace function public.save_proforma_invoice(p jsonb, p_items jsonb)
returns uuid language plpgsql security invoker set search_path = public as $$
declare v_id uuid := coalesce(nullif(p->>'id','')::uuid, gen_random_uuid());
begin
  if not public.is_member() then
    raise exception 'You are not on the GlassStudio team.' using errcode = '42501';
  end if;

  insert into public.proforma_invoices as pi (
    id, no, lead_id, quote_id, subject, client_name, client_company, client_phone, client_email, client_address, client_gstin,
    ship_company, ship_address, ship_phone,
    date, valid_till, unit, gst_mode, transport, discount_type, discount, terms, notes, status, total, sample)
  values (
    v_id, p->>'no', nullif(p->>'lead_id','')::uuid, nullif(p->>'quote_id','')::uuid, coalesce(p->>'subject',''),
    coalesce(p->>'client_name',''), coalesce(p->>'client_company',''), coalesce(p->>'client_phone',''),
    coalesce(p->>'client_email',''), coalesce(p->>'client_address',''), coalesce(p->>'client_gstin',''),
    coalesce(p->>'ship_company',''), coalesce(p->>'ship_address',''), coalesce(p->>'ship_phone',''),
    coalesce(nullif(p->>'date','')::date, current_date), nullif(p->>'valid_till','')::date,
    coalesce(nullif(p->>'unit',''),'ft'), coalesce(nullif(p->>'gst_mode',''),'cgst'),
    coalesce(nullif(p->>'transport','')::numeric,0), coalesce(nullif(p->>'discount_type',''),'pct'),
    coalesce(nullif(p->>'discount','')::numeric,0), coalesce(p->>'terms',''), coalesce(p->>'notes',''),
    coalesce(nullif(p->>'status',''),'Draft'), coalesce(nullif(p->>'total','')::numeric,0), coalesce((p->>'sample')::boolean,false))
  on conflict (id) do update set
    no = excluded.no, lead_id = excluded.lead_id, quote_id = excluded.quote_id, subject = excluded.subject,
    client_name = excluded.client_name, client_company = excluded.client_company, client_phone = excluded.client_phone,
    client_email = excluded.client_email, client_address = excluded.client_address, client_gstin = excluded.client_gstin,
    ship_company = excluded.ship_company, ship_address = excluded.ship_address, ship_phone = excluded.ship_phone,
    date = excluded.date, valid_till = excluded.valid_till, unit = excluded.unit, gst_mode = excluded.gst_mode,
    transport = excluded.transport, discount_type = excluded.discount_type, discount = excluded.discount,
    terms = excluded.terms, notes = excluded.notes, status = excluded.status, total = excluded.total;

  delete from public.proforma_invoice_items where proforma_id = v_id;

  insert into public.proforma_invoice_items (proforma_id, position, description, kind, actual_w, actual_h, w, h, qty, rate)
  select v_id, (t.ord - 1)::int,
         coalesce(t.e->>'desc',''), coalesce(nullif(t.e->>'kind',''),'area'),
         nullif(t.e->>'actual_w','')::numeric, nullif(t.e->>'actual_h','')::numeric,
         nullif(t.e->>'w','')::numeric, nullif(t.e->>'h','')::numeric,
         coalesce(nullif(t.e->>'qty','')::numeric,0), coalesce(nullif(t.e->>'rate','')::numeric,0)
  from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) with ordinality as t(e, ord);

  return v_id;
end $$;

-- ---------- Team management ----------
-- The very first person to sign in becomes the owner. After that, only the owner adds people.
create or replace function public.claim_ownership() returns text
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  if auth.uid() is null then return null; end if;
  select role into r from public.members where user_id = auth.uid();
  if r is not null then return r; end if;
  lock table public.members in share row exclusive mode;
  if not exists (select 1 from public.members) then
    insert into public.members (user_id, role) values (auth.uid(), 'owner');
    return 'owner';
  end if;
  return null;
end $$;

create or replace function public.list_members()
returns table (user_id uuid, email text, role text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select m.user_id, u.email::text, m.role, m.created_at
  from public.members m join auth.users u on u.id = m.user_id
  where public.is_member()
  order by m.role = 'owner' desc, m.created_at;
$$;

create or replace function public.add_member(p_email text) returns text
language plpgsql security definer set search_path = public as $$
declare v_uid uuid;
begin
  if not public.is_owner() then raise exception 'Only the owner can add people to the team.'; end if;
  select id into v_uid from auth.users where lower(email) = lower(trim(p_email)) limit 1;
  if v_uid is null then
    raise exception 'No login exists for %. First create it in Supabase → Authentication → Users → Add user.', trim(p_email);
  end if;
  insert into public.members (user_id, role) values (v_uid, 'staff') on conflict (user_id) do nothing;
  return 'staff';
end $$;

create or replace function public.remove_member(p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'Only the owner can remove people from the team.'; end if;
  if p_user = auth.uid() then raise exception 'You can''t remove yourself.'; end if;
  delete from public.members where user_id = p_user and role <> 'owner';
end $$;

revoke all on function public.claim_ownership()      from public, anon;
revoke all on function public.list_members()         from public, anon;
revoke all on function public.add_member(text)       from public, anon;
revoke all on function public.remove_member(uuid)    from public, anon;
revoke all on function public.save_quotation(jsonb, jsonb) from public, anon;
revoke all on function public.save_invoice(jsonb, jsonb)   from public, anon;
revoke all on function public.save_proforma_invoice(jsonb, jsonb) from public, anon;
grant execute on function public.claim_ownership()      to authenticated;
grant execute on function public.list_members()         to authenticated;
grant execute on function public.add_member(text)       to authenticated;
grant execute on function public.remove_member(uuid)    to authenticated;
grant execute on function public.save_quotation(jsonb, jsonb) to authenticated;
grant execute on function public.save_invoice(jsonb, jsonb)   to authenticated;
grant execute on function public.save_proforma_invoice(jsonb, jsonb) to authenticated;
grant execute on function public.is_member() to authenticated;
grant execute on function public.is_owner()  to authenticated;

-- ---------- Table permissions for signed-in users ----------
-- New Supabase projects don't grant these automatically. Row Level Security above still
-- limits every row to team members; anonymous visitors get nothing.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.leads, public.lead_activity, public.quotations, public.quotation_items, public.invoices, public.invoice_items, public.proforma_invoices, public.proforma_invoice_items, public.settings to authenticated;
grant select on public.members to authenticated;
revoke all on public.members, public.leads, public.lead_activity, public.quotations, public.quotation_items, public.invoices, public.invoice_items, public.proforma_invoices, public.proforma_invoice_items, public.settings from anon;

-- ---------- Live updates between devices ----------
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['leads','lead_activity','quotations','quotation_items','invoices','invoice_items','proforma_invoices','proforma_invoice_items','settings'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

-- Tell the API to pick up the new tables and functions right away
notify pgrst, 'reload schema';
