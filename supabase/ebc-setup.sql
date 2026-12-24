-- EBC Trek 2027 planning hub: tables, login and API.
-- Run once in the Supabase SQL editor (MyFamilyHub project). Safe to re-run:
-- it never drops data, and it only sets the password if none is set yet.
-- Before a first run on a NEW database, replace __PASSWORD__ below with the
-- family password. (The live database already has its password set.)
--
-- Everything lives in tables prefixed ebc_. Row Level Security is ON with no
-- policies, so the public (anon) key cannot read or write them directly. The
-- website only talks to the SECURITY DEFINER functions below, which check a
-- session token that is issued only after the shared password is entered.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.ebc_settings (
  key        text primary key,
  value      jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.ebc_sessions (
  token      text primary key,
  member     text not null,
  created_at timestamptz not null default now(),
  last_seen  timestamptz not null default now()
);

create table if not exists public.ebc_lists (
  id         uuid primary key default gen_random_uuid(),
  section    text not null,
  title      text not null,
  owner      text,
  kind       text not null default 'check',
  sort       double precision not null default 0,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ebc_items (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid references public.ebc_lists(id) on delete cascade,
  section    text not null,
  kind       text not null default 'check',
  title      text,
  body       text,
  url        text,
  image_url  text,
  owner      text,
  due        date,
  status     text,
  done       boolean not null default false,
  data       jsonb not null default '{}'::jsonb,
  sort       double precision not null default 0,
  created_by text,
  updated_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists ebc_items_section_idx on public.ebc_items(section);
create index if not exists ebc_items_list_idx on public.ebc_items(list_id);

alter table public.ebc_settings enable row level security;
alter table public.ebc_sessions enable row level security;
alter table public.ebc_lists    enable row level security;
alter table public.ebc_items    enable row level security;
revoke all on public.ebc_settings, public.ebc_sessions, public.ebc_lists, public.ebc_items from anon, authenticated;

-- Members and the shared password (password only set if missing).
insert into public.ebc_settings(key, value) values ('members', '["Larbi","Adam","Norah"]'::jsonb)
  on conflict (key) do nothing;
insert into public.ebc_settings(key, value) values ('start_date', '"2027-05-12"'::jsonb)
  on conflict (key) do nothing;
insert into public.ebc_settings(key, value)
  values ('password_hash', to_jsonb(extensions.crypt('__PASSWORD__', extensions.gen_salt('bf'))))
  on conflict (key) do nothing;

-- ── internal: resolve a session token to a member name ─────────────────────
create or replace function public.ebc_whoami(p_token text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare m text;
begin
  update ebc_sessions set last_seen = now()
   where token = p_token and last_seen > now() - interval '90 days'
   returning member into m;
  if m is null then raise exception 'not_signed_in' using errcode = '28000'; end if;
  return m;
end $$;
revoke all on function public.ebc_whoami(text) from public, anon, authenticated;

-- ── login / logout ─────────────────────────────────────────────────────────
create or replace function public.ebc_login(p_member text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare h text; members jsonb; t text;
begin
  select value into members from ebc_settings where key = 'members';
  select value #>> '{}' into h from ebc_settings where key = 'password_hash';
  if h is null or not (members ? p_member) or crypt(p_password, h) <> h then
    perform pg_sleep(0.8);
    raise exception 'bad_login' using errcode = '28P01';
  end if;
  t := encode(gen_random_bytes(24), 'hex');
  insert into ebc_sessions(token, member) values (t, p_member);
  delete from ebc_sessions where last_seen < now() - interval '90 days';
  return jsonb_build_object('token', t, 'member', p_member);
end $$;

create or replace function public.ebc_logout(p_token text)
returns void language sql security definer set search_path = public as $$
  delete from ebc_sessions where token = p_token;
$$;

create or replace function public.ebc_members()
returns jsonb language sql security definer set search_path = public as $$
  select coalesce((select value from ebc_settings where key = 'members'), '[]'::jsonb);
$$;

-- ── read everything ────────────────────────────────────────────────────────
create or replace function public.ebc_state(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me text;
begin
  me := ebc_whoami(p_token);
  return jsonb_build_object(
    'me', me,
    'settings', coalesce((select jsonb_object_agg(key, value) from ebc_settings where key <> 'password_hash'), '{}'::jsonb),
    'lists', coalesce((select jsonb_agg(to_jsonb(l) order by l.sort, l.created_at) from ebc_lists l), '[]'::jsonb),
    'items', coalesce((select jsonb_agg(to_jsonb(i) order by i.sort, i.created_at) from ebc_items i), '[]'::jsonb),
    'server_time', now()
  );
end $$;

-- ── lists ──────────────────────────────────────────────────────────────────
create or replace function public.ebc_save_list(p_token text, p_list jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me text; r ebc_lists;
begin
  me := ebc_whoami(p_token);
  insert into ebc_lists(id, section, title, owner, kind, sort, created_by)
  values (coalesce((p_list->>'id')::uuid, gen_random_uuid()), p_list->>'section', coalesce(p_list->>'title','Untitled list'),
          nullif(p_list->>'owner',''), coalesce(p_list->>'kind','check'), coalesce((p_list->>'sort')::float8, 0), me)
  on conflict (id) do update set
    section = excluded.section, title = excluded.title, owner = excluded.owner,
    kind = excluded.kind, sort = excluded.sort, updated_at = now()
  returning * into r;
  return to_jsonb(r);
end $$;

create or replace function public.ebc_delete_list(p_token text, p_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  perform ebc_whoami(p_token);
  delete from ebc_lists where id = p_id;
end $$;

-- ── items ──────────────────────────────────────────────────────────────────
create or replace function public.ebc_save_item(p_token text, p_item jsonb)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare me text; r ebc_items;
begin
  me := ebc_whoami(p_token);
  insert into ebc_items(id, list_id, section, kind, title, body, url, image_url, owner, due, status, done, data, sort, created_by, updated_by)
  values (coalesce((p_item->>'id')::uuid, gen_random_uuid()), nullif(p_item->>'list_id','')::uuid, p_item->>'section',
          coalesce(p_item->>'kind','check'), p_item->>'title', p_item->>'body', nullif(p_item->>'url',''), nullif(p_item->>'image_url',''),
          nullif(p_item->>'owner',''), nullif(p_item->>'due','')::date, nullif(p_item->>'status',''),
          coalesce((p_item->>'done')::boolean, false), coalesce(p_item->'data','{}'::jsonb),
          coalesce((p_item->>'sort')::float8, extract(epoch from now())), me, me)
  on conflict (id) do update set
    list_id = excluded.list_id, section = excluded.section, kind = excluded.kind, title = excluded.title,
    body = excluded.body, url = excluded.url, image_url = excluded.image_url, owner = excluded.owner,
    due = excluded.due, status = excluded.status, done = excluded.done, data = excluded.data,
    sort = excluded.sort, updated_by = me, updated_at = now()
  returning * into r;
  return to_jsonb(r);
end $$;

create or replace function public.ebc_delete_item(p_token text, p_id uuid)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  perform ebc_whoami(p_token);
  delete from ebc_items where id = p_id;
end $$;

-- ── settings and password ──────────────────────────────────────────────────
create or replace function public.ebc_set_setting(p_token text, p_key text, p_value jsonb)
returns void language plpgsql security definer set search_path = public, extensions as $$
begin
  perform ebc_whoami(p_token);
  if p_key in ('password_hash', 'members') then raise exception 'not_allowed'; end if;
  insert into ebc_settings(key, value, updated_at) values (p_key, p_value, now())
  on conflict (key) do update set value = excluded.value, updated_at = now();
end $$;

create or replace function public.ebc_change_password(p_token text, p_old text, p_new text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare h text;
begin
  perform ebc_whoami(p_token);
  select value #>> '{}' into h from ebc_settings where key = 'password_hash';
  if crypt(p_old, h) <> h then perform pg_sleep(0.8); raise exception 'bad_password'; end if;
  if length(coalesce(p_new,'')) < 8 then raise exception 'too_short'; end if;
  update ebc_settings set value = to_jsonb(crypt(p_new, gen_salt('bf'))), updated_at = now() where key = 'password_hash';
  delete from ebc_sessions where token <> p_token;   -- everyone else signs in again
end $$;

-- ── first-run seed: only when there are no lists yet ───────────────────────
create or replace function public.ebc_seed(p_token text, p_lists jsonb, p_items jsonb)
returns boolean language plpgsql security definer set search_path = public, extensions as $$
declare me text; l jsonb; it jsonb; new_id uuid;
begin
  me := ebc_whoami(p_token);
  perform pg_advisory_xact_lock(hashtext('ebc_seed'));
  if exists (select 1 from ebc_lists) or exists (select 1 from ebc_items) then return false; end if;
  for l in select * from jsonb_array_elements(p_lists) loop
    insert into ebc_lists(section, title, owner, kind, sort, created_by)
    values (l->>'section', l->>'title', nullif(l->>'owner',''), coalesce(l->>'kind','check'), coalesce((l->>'sort')::float8,0), me)
    returning id into new_id;
    for it in select * from jsonb_array_elements(coalesce(l->'items','[]'::jsonb)) loop
      insert into ebc_items(list_id, section, kind, title, body, url, owner, due, status, data, sort, created_by, updated_by)
      values (new_id, l->>'section', coalesce(it->>'kind', l->>'kind', 'check'), it->>'title', it->>'body', nullif(it->>'url',''),
              nullif(it->>'owner',''), nullif(it->>'due','')::date, nullif(it->>'status',''), coalesce(it->'data','{}'::jsonb),
              coalesce((it->>'sort')::float8,0), me, me);
    end loop;
  end loop;
  for it in select * from jsonb_array_elements(coalesce(p_items,'[]'::jsonb)) loop
    insert into ebc_items(section, kind, title, body, url, owner, due, status, data, sort, created_by, updated_by)
    values (it->>'section', coalesce(it->>'kind','note'), it->>'title', it->>'body', nullif(it->>'url',''), nullif(it->>'owner',''),
            nullif(it->>'due','')::date, nullif(it->>'status',''), coalesce(it->'data','{}'::jsonb), coalesce((it->>'sort')::float8,0), me, me);
  end loop;
  return true;
end $$;

grant execute on function public.ebc_login(text,text), public.ebc_logout(text), public.ebc_members(),
  public.ebc_state(text), public.ebc_save_list(text,jsonb), public.ebc_delete_list(text,uuid),
  public.ebc_save_item(text,jsonb), public.ebc_delete_item(text,uuid), public.ebc_set_setting(text,text,jsonb),
  public.ebc_change_password(text,text,text), public.ebc_seed(text,jsonb,jsonb)
  to anon, authenticated;

-- ── photo uploads: a public bucket that accepts images up to 8 MB ──────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ebc-trek', 'ebc-trek', true, 8388608, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

drop policy if exists "ebc-trek uploads" on storage.objects;
create policy "ebc-trek uploads" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'ebc-trek');

-- Make the API see the new functions immediately.
notify pgrst, 'reload schema';

-- Check: should list members, password_hash (set) and start_date
select key, case when key = 'password_hash' then '(set)' else value::text end as value from public.ebc_settings order by key;
