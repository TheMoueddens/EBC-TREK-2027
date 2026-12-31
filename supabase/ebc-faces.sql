-- ═══════════════════════════════════════════════════════════════════════════
-- EBC Trek 2027 · profile photos on the sign-in screen
--
-- Adds ebc_faces(): each person's profile photo and colour, readable before
-- signing in, so the sign-in screen can show them. It returns nothing else:
-- no names beyond the three members, no other profile fields, no lists.
-- The photos already sit in the public 'ebc-trek' storage bucket.
--
-- Run once in the Supabase SQL editor for the MyFamilyHub project:
--   https://supabase.com/dashboard/project/ppudhskvrnvowflvjmqr/sql/new
-- Safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════

create or replace function public.ebc_faces()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(owner, jsonb_build_object('photo', image_url, 'color', data->>'color')), '{}'::jsonb)
  from (
    select distinct on (owner) owner, image_url, data
    from ebc_items
    where section = 'profile' and kind = 'profile' and owner is not null
    order by owner, updated_at desc
  ) p;
$$;

revoke all on function public.ebc_faces() from public;
grant execute on function public.ebc_faces() to anon, authenticated;

notify pgrst, 'reload schema';
