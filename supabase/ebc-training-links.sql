-- ═══════════════════════════════════════════════════════════════════════════
-- EBC Trek 2027 · Form videos for the training regimen
--
-- Attaches a verified YouTube link to 12 exercises. Every URL was checked
-- against YouTube's oEmbed endpoint on 2026-12-24 and was live and public.
--
-- Run in the Supabase SQL editor for the MyFamilyHub project:
--   https://supabase.com/dashboard/project/ppudhskvrnvowflvjmqr/sql/new
--
-- Safe to re-run. It only fills in exercises whose link is still empty, so any
-- link you have swapped by hand in the app is left alone.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

with links(title, url) as (values
  ('Romanian deadlifts', 'https://www.youtube.com/watch?v=hQgFixeXdZo'),
  ('Bird dogs', 'https://www.youtube.com/watch?v=ZdAHe9_HeEw'),
  ('Side plank', 'https://www.youtube.com/watch?v=0M-erHBl48U'),
  ('Hip adductor machine', 'https://www.youtube.com/watch?v=SeB0Bvn9YnQ'),
  ('90/90 hip switches', 'https://www.youtube.com/watch?v=HUZimFZJZWU'),
  ('Controlled hip circles', 'https://www.youtube.com/watch?v=zbH4XmSREoc'),
  ('Lateral lunges', 'https://www.youtube.com/watch?v=vwK7vZNQwUI'),
  ('Open-book rotations', 'https://www.youtube.com/watch?v=rKk4lgcQ6dE'),
  ('Hip flexor stretch', 'https://www.youtube.com/watch?v=8AI8EyUk-eM'),
  ('Pigeon pose', 'https://www.youtube.com/watch?v=zuYbjkuKLKY'),
  ('Calf stretches', 'https://www.youtube.com/watch?v=TXVLJ3WH8Zg'),
  ('Hamstring stretches', 'https://www.youtube.com/watch?v=yT4mIxlAklo')
)
update public.ebc_items i
   set url = l.url, updated_at = now()
  from links l
 where i.section = 'training-regimen'
   and i.kind    = 'exercise'
   and i.title   = l.title
   and coalesce(i.url, '') = '';

commit;

-- ── check: every exercise and the link it now carries ──────────────────────
select data->>'group' as grp, title, coalesce(url, '—') as video
  from public.ebc_items
 where section = 'training-regimen'
 order by 1, created_at;
