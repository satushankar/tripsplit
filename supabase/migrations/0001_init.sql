-- TripSplit schema. Money = bigint paise. Every editable row has `version` for optimistic concurrency.

create table public.trips (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  origin text not null,
  destination text not null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  currency text not null default 'INR',
  join_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  status text not null default 'active' check (status in ('active', 'closed')),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  version int not null default 1
);

create table public.members (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  user_id uuid,                       -- null = person added by admin without the app
  display_name text not null check (length(trim(display_name)) between 1 and 40),
  role text not null default 'member' check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  joined_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  left_on date,                        -- not charged for expenses on/after this day
  upi_id text,
  version int not null default 1,
  unique (trip_id, user_id)
);

create table public.stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  position double precision not null,  -- fractional index: insert-between updates one row
  mode_from_prev text check (mode_from_prev in ('car', 'bus', 'train', 'flight', 'bike', 'walk')),
  arrive_at timestamptz,
  depart_at timestamptz,
  notes text,
  lat double precision,
  lng double precision,
  version int not null default 1,
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  amount_minor bigint not null check (amount_minor > 0),
  category text not null check (category in ('stay', 'food', 'transport', 'activities', 'shopping', 'other')),
  spent_on date not null,
  paid_by uuid not null references public.members on delete restrict,
  split_type text not null check (split_type in ('equal', 'exact')),
  is_planned boolean not null default false,
  created_by uuid default auth.uid(),
  version int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.expense_splits (
  expense_id uuid not null references public.expenses on delete cascade,
  member_id uuid not null references public.members on delete restrict,
  share_minor bigint not null check (share_minor >= 0),
  primary key (expense_id, member_id)
);

create table public.activity (
  id bigint generated always as identity primary key,
  trip_id uuid not null references public.trips on delete cascade,
  actor text not null,
  text text not null check (length(text) <= 200),
  created_at timestamptz not null default now()
);

create index on public.members (trip_id);
create index on public.members (user_id);
create index on public.stops (trip_id, position);
create index on public.expenses (trip_id, spent_on);
create index on public.expenses (paid_by);
create index on public.expense_splits (member_id);
create index on public.activity (trip_id, created_at desc);

-- ── helpers ──────────────────────────────────────────────
create function public.is_member(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where trip_id = t and user_id = (select auth.uid()))
$$;

create function public.is_admin(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where trip_id = t and user_id = (select auth.uid()) and role = 'admin')
$$;

create function public.can_edit(t uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_member(t) and exists (select 1 from public.trips where id = t and status = 'active')
$$;

-- ── RLS ──────────────────────────────────────────────────
alter table public.trips enable row level security;
alter table public.members enable row level security;
alter table public.stops enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.activity enable row level security;

create policy trips_read on public.trips for select to authenticated using (public.is_member(id));
create policy trips_admin_update on public.trips for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));

create policy members_read on public.members for select to authenticated using (public.is_member(trip_id));
create policy members_admin_insert on public.members for insert to authenticated
  with check (public.is_admin(trip_id) and user_id is null);
create policy members_admin_update on public.members for update to authenticated
  using (public.is_admin(trip_id)) with check (public.is_admin(trip_id));

create policy stops_read on public.stops for select to authenticated using (public.is_member(trip_id));
create policy stops_insert on public.stops for insert to authenticated with check (public.can_edit(trip_id));
create policy stops_update on public.stops for update to authenticated using (public.can_edit(trip_id)) with check (public.can_edit(trip_id));
create policy stops_delete on public.stops for delete to authenticated using (public.can_edit(trip_id));

create policy expenses_read on public.expenses for select to authenticated using (public.is_member(trip_id));
create policy expenses_delete on public.expenses for delete to authenticated
  using (public.can_edit(trip_id) and (created_by = (select auth.uid()) or public.is_admin(trip_id)));
-- insert/update only through save_expense() (validates sums + late-joiner rule)

create policy splits_read on public.expense_splits for select to authenticated
  using (exists (select 1 from public.expenses e where e.id = expense_id and public.is_member(e.trip_id)));

create policy activity_read on public.activity for select to authenticated using (public.is_member(trip_id));
create policy activity_insert on public.activity for insert to authenticated with check (public.is_member(trip_id));

-- ── RPCs ─────────────────────────────────────────────────
create function public.create_trip(p_name text, p_origin text, p_destination text, p_start date, p_end date,
                                   p_currency text, p_display_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  insert into public.trips (name, origin, destination, start_date, end_date, currency)
    values (p_name, p_origin, p_destination, p_start, p_end, coalesce(nullif(p_currency, ''), 'INR')) returning id into t;
  insert into public.members (trip_id, user_id, display_name, role, joined_on)
    values (t, auth.uid(), p_display_name, 'admin', least(p_start, (now() at time zone 'Asia/Kolkata')::date));
  insert into public.stops (trip_id, name, position, arrive_at) values (t, p_origin, 1, p_start);
  insert into public.stops (trip_id, name, position, mode_from_prev, arrive_at) values (t, p_destination, 2, 'car', p_end);
  insert into public.activity (trip_id, actor, text) values (t, p_display_name, 'created the trip');
  return t;
end $$;

create function public.join_trip(p_code text, p_display_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare t uuid; st text;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  select id, status into t, st from public.trips where join_code = upper(trim(p_code));
  if t is null then raise exception 'No trip with code %', upper(trim(p_code)); end if;
  if exists (select 1 from public.members where trip_id = t and user_id = auth.uid()) then return t; end if;
  if st <> 'active' then raise exception 'This trip is closed'; end if;
  insert into public.members (trip_id, user_id, display_name) values (t, auth.uid(), p_display_name);
  insert into public.activity (trip_id, actor, text) values (t, p_display_name, 'joined the trip');
  return t;
end $$;

-- Atomic expense + splits. Server re-checks everything the client checked.
create function public.save_expense(p jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  t uuid := (p->>'trip_id')::uuid;
  eid uuid := nullif(p->>'id', '')::uuid;
  amt bigint := (p->>'amount_minor')::bigint;
  day date := (p->>'spent_on')::date;
  payer uuid := (p->>'paid_by')::uuid;
  s jsonb := coalesce(p->'splits', '[]'::jsonb);
  tot bigint;
begin
  if not public.can_edit(t) then raise exception 'You cannot edit this trip (not a member, or trip closed)'; end if;
  if amt is null or amt <= 0 then raise exception 'Amount must be more than zero'; end if;
  if jsonb_array_length(s) = 0 then raise exception 'Pick at least one person to split with'; end if;
  select sum((x->>'share_minor')::bigint) into tot from jsonb_array_elements(s) x;
  if tot <> amt then raise exception 'Shares add up to % paise but amount is % paise', tot, amt; end if;
  if exists (select 1 from jsonb_array_elements(s) x where (x->>'share_minor')::bigint < 0) then
    raise exception 'Shares cannot be negative'; end if;
  if not exists (select 1 from public.members where id = payer and trip_id = t) then raise exception 'Payer is not on this trip'; end if;
  if exists (select 1 from jsonb_array_elements(s) x
             where not exists (select 1 from public.members m where m.id = (x->>'member_id')::uuid and m.trip_id = t)) then
    raise exception 'Someone in the split is not on this trip'; end if;
  if not public.is_admin(t) and exists (
      select 1 from jsonb_array_elements(s) x join public.members m on m.id = (x->>'member_id')::uuid
      where m.joined_on > day or (m.left_on is not null and m.left_on <= day)) then
    raise exception 'Only the trip admin can charge someone for a day they were not on the trip'; end if;

  if eid is null then
    insert into public.expenses (trip_id, title, amount_minor, category, spent_on, paid_by, split_type, is_planned)
    values (t, p->>'title', amt, p->>'category', day, payer, p->>'split_type', coalesce((p->>'is_planned')::boolean, false))
    returning id into eid;
  else
    update public.expenses set title = p->>'title', amount_minor = amt, category = p->>'category', spent_on = day,
      paid_by = payer, split_type = p->>'split_type', is_planned = coalesce((p->>'is_planned')::boolean, false),
      version = version + 1, updated_at = now()
    where id = eid and trip_id = t and version = (p->>'version')::int;
    if not found then raise exception 'conflict: someone else changed this expense. Reloaded the latest version.' using errcode = '40001'; end if;
    delete from public.expense_splits where expense_id = eid;
  end if;
  insert into public.expense_splits (expense_id, member_id, share_minor)
    select eid, (x->>'member_id')::uuid, (x->>'share_minor')::bigint from jsonb_array_elements(s) x;
  return eid;
end $$;

-- Members set their own name + UPI id (role/dates stay admin-only).
create function public.update_me(p_trip uuid, p_display_name text, p_upi text)
returns void language sql security definer set search_path = '' as $$
  update public.members set display_name = p_display_name, upi_id = nullif(trim(p_upi), ''), version = version + 1
  where trip_id = p_trip and user_id = (select auth.uid());
$$;

-- One-click demo: the PDF's Rajasthan scenario, caller is the admin ("Aman").
create function public.create_demo_trip(p_display_name text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  d1 date := (now() at time zone 'Asia/Kolkata')::date - 5;
  t uuid; a uuid; r uuid; k uuid; n uuid; e uuid;
begin
  if auth.uid() is null then raise exception 'sign in first'; end if;
  insert into public.trips (name, origin, destination, start_date, end_date) values ('Rajasthan Trip', 'Delhi', 'Udaipur', d1, d1 + 5) returning id into t;
  insert into public.members (trip_id, user_id, display_name, role, joined_on, joined_at) values (t, auth.uid(), coalesce(nullif(trim(p_display_name), ''), 'Aman'), 'admin', d1, d1) returning id into a;
  insert into public.members (trip_id, display_name, joined_on, joined_at) values (t, 'Riya', d1, d1) returning id into r;
  insert into public.members (trip_id, display_name, joined_on, joined_at) values (t, 'Karan', d1, d1) returning id into k;
  insert into public.members (trip_id, display_name, joined_on, joined_at) values (t, 'Neha', d1 + 3, d1 + 3 + time '11:30') returning id into n;
  insert into public.stops (trip_id, name, position, mode_from_prev, arrive_at, depart_at, notes, lat, lng) values
    (t, 'Delhi',   1,   null,    null,                    d1 + time '06:00',     'Meet at NDLS platform 1', 28.6139, 77.2090),
    (t, 'Jaipur',  2,   'train', d1 + time '10:30',       d1 + 2 + time '09:00', 'Hotel booked near Hawa Mahal', 26.9124, 75.7873),
    (t, 'Ajmer',   2.5, 'car',   d1 + 2 + time '11:30',   d1 + 2 + time '16:00', 'Added on Day 3', 26.4499, 74.6399),
    (t, 'Pushkar', 3,   'car',   d1 + 2 + time '17:00',   d1 + 4 + time '08:00', 'Scooters on Day 4', 26.4897, 74.5511),
    (t, 'Udaipur', 4,   'bus',   d1 + 4 + time '15:00',   null,                  'Lake Pichola sunset', 24.5854, 73.7125);
  insert into public.expenses (trip_id, title, amount_minor, category, spent_on, paid_by, split_type, is_planned)
    values (t, 'Jaipur hotel booking', 900000, 'stay', d1, a, 'equal', true) returning id into e;
  insert into public.expense_splits values (e, a, 300000), (e, r, 300000), (e, k, 300000);
  insert into public.expenses (trip_id, title, amount_minor, category, spent_on, paid_by, split_type)
    values (t, 'Dinner in Jaipur', 240000, 'food', d1 + 1, r, 'equal') returning id into e;
  insert into public.expense_splits values (e, a, 80000), (e, r, 80000), (e, k, 80000);
  insert into public.expenses (trip_id, title, amount_minor, category, spent_on, paid_by, split_type)
    values (t, 'Scooter rental', 120000, 'transport', d1 + 3, k, 'equal') returning id into e;
  insert into public.expense_splits values (e, a, 30000), (e, r, 30000), (e, k, 30000), (e, n, 30000);
  insert into public.activity (trip_id, actor, text) values (t, 'TripSplit', 'loaded the Rajasthan demo trip');
  return t;
end $$;

revoke execute on function public.create_trip, public.join_trip, public.save_expense, public.update_me, public.create_demo_trip from public, anon;
grant execute on function public.create_trip, public.join_trip, public.save_expense, public.update_me, public.create_demo_trip to authenticated;

-- Realtime (RLS still applies to subscribers)
alter publication supabase_realtime add table public.trips, public.members, public.stops, public.expenses, public.expense_splits, public.activity;
