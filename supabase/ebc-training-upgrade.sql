-- ═══════════════════════════════════════════════════════════════════════════
-- EBC Trek 2027 · Training section upgrade
--
-- Adds the master training regimen (19 exercises), the 5 programme phases and the
-- 8 starter milestones to the LIVE database, and archives the five old
-- training checklists that the new Program tab replaces.
--
-- Run once in the Supabase SQL editor for the MyFamilyHub project:
--   https://supabase.com/dashboard/project/ppudhskvrnvowflvjmqr/sql/new
--
-- Safe to re-run: every insert is guarded, and nothing is deleted. The old
-- checklists are only moved out of sight, into section 'training-archive'.
-- ═══════════════════════════════════════════════════════════════════════════

begin;

-- ── 1. the master regimen, the phases and the milestones ───────────────────
-- Skipped entirely if any of them already exist, so a second run changes nothing.
with incoming(section, kind, title, body, due, data, sort) as (values
  ('training-regimen', 'exercise', 'Incline treadmill or Stairmaster', 'The steadiest way to get vertical in Florida. Conversation pace: if you can''t talk, slow down.', null, '{"group":"hike","metric":"session","startWk":60,"endWk":120,"unit":"min","load":"8–12% incline, hands off the rails"}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Outdoor hiking', 'Time on your feet is the whole point. Parking garages, Sugarloaf Mountain, anywhere with a slope.', null, '{"group":"hike","metric":"session","startWk":2,"endWk":6,"unit":"h","load":"Real ground, in the boots"}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Consecutive-day outdoor hiking', 'Walking tired is the skill the trek actually asks for. From Phase 3 on, this is the most useful session of the week.', null, '{"group":"hike","metric":"session","startWk":null,"endWk":null,"unit":"h","load":"Two days back to back, every other weekend"}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Weighted backpack treadmill / Stairmaster', 'Same machine, now with the pack you''ll carry. Add weight before you add speed.', null, '{"group":"strength","metric":"session","startWk":20,"endWk":45,"unit":"min","load":"10 lb → 20 lb in the pack"}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Weighted backpack outdoor hiking', 'The closest thing to a trek day. Use the actual daypack and the actual boots.', null, '{"group":"strength","metric":"session","startWk":1,"endWk":4,"unit":"h","load":"10 lb → 20 lb in the pack"}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Romanian deadlifts', 'Hamstrings and glutes for the long climbs. Hinge at the hip, back flat, slow on the way down.', null, '{"group":"strength","metric":"reps","sets":3,"lo":20,"hi":30,"load":"Light bar or dumbbells","perSide":false}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Bird dogs', 'Keeps the trunk quiet when the pack pulls you around.', null, '{"group":"strength","metric":"reps","sets":3,"lo":20,"hi":30,"load":"Bodyweight, slow and steady","perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Front plank', 'Build the hold rather than the number of sets.', null, '{"group":"strength","metric":"hold","sets":3,"lo":45,"hi":90,"perSide":false}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Side plank', 'Hips for the sidehill traverses above Namche.', null, '{"group":"strength","metric":"hold","sets":3,"lo":30,"hi":60,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Hip adductor machine', 'Stabilises the knee on rocky, uneven ground.', null, '{"group":"strength","metric":"reps","sets":3,"lo":30,"hi":50,"load":"The lightest plate you can still feel","perSide":false}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Calf raises', 'The highest-rep thing we do. Calves carry you up the steps to Namche and absorb every one on the way down.', null, '{"group":"strength","metric":"reps","sets":4,"lo":50,"hi":100,"load":"Bodyweight first; add the pack before dumbbells","perSide":false}'::jsonb, 0),
  ('training-regimen', 'exercise', '90/90 hip switches', 'Floor, both knees bent, rotate side to side under control.', null, '{"group":"dynamic","metric":"reps","sets":2,"lo":10,"hi":15,"load":null,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Controlled hip circles', 'Slow and deliberate, through the full range.', null, '{"group":"dynamic","metric":"reps","sets":2,"lo":10,"hi":null,"load":null,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Lateral lunges', 'Wakes up the adductors before they have to work.', null, '{"group":"dynamic","metric":"reps","sets":2,"lo":10,"hi":12,"load":null,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Open-book rotations', 'Side-lying, open the top arm and follow it with your eyes.', null, '{"group":"dynamic","metric":"reps","sets":2,"lo":10,"hi":null,"load":null,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Hip flexor stretch', 'Undoes the desk and the climbing.', null, '{"group":"static","metric":"hold","sets":2,"lo":45,"hi":60,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Pigeon pose', 'Glutes and outer hip. Breathe, don''t force it.', null, '{"group":"static","metric":"hold","sets":2,"lo":60,"hi":90,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Calf stretches', 'Straight knee first, then bent knee for the soleus.', null, '{"group":"static","metric":"hold","sets":2,"lo":45,"hi":60,"perSide":true}'::jsonb, 0),
  ('training-regimen', 'exercise', 'Hamstring stretches', 'Gentle. Long and loose beats short and heroic.', null, '{"group":"static","metric":"hold","sets":2,"lo":45,"hi":60,"perSide":true}'::jsonb, 0),
  ('training', 'phase', 'Phase 1 · Base', 'Build the habit and a clean aerobic base. No pack yet, no heroics. Get the boots and start putting miles in them.', '2026-12-21'::date, '{"end":"2027-01-31","cardio":"60 min/week","hike":"2 h/week","strength":"2 × /week","pack":"No pack"}'::jsonb, 20808),
  ('training', 'phase', 'Phase 2 · Build', 'Longer sessions, and the pack appears. Strength reps climb; the weight does not.', '2027-02-01'::date, '{"end":"2027-02-28","cardio":"80 min/week","hike":"3 h/week","strength":"2 × /week","pack":"10 lb"}'::jsonb, 20850),
  ('training', 'phase', 'Phase 3 · Load', 'Back-to-back weekend days become the point. Full pack weight on at least one hike a week.', '2027-03-01'::date, '{"end":"2027-04-04","cardio":"100 min/week","hike":"4–5 h/week","strength":"3 × /week","pack":"15 lb"}'::jsonb, 20878),
  ('training', 'phase', 'Phase 4 · Peak', 'The biggest weeks of the plan, including a real test-trek weekend in the mountains.', '2027-04-05'::date, '{"end":"2027-05-02","cardio":"120 min/week","hike":"6 h/week","strength":"2 × /week","pack":"20 lb"}'::jsonb, 20913),
  ('training', 'phase', 'Phase 5 · Taper', 'Easy walking only. Nothing heavy, nothing new, nothing you have never done before. Sleep and pack.', '2027-05-03'::date, '{"end":"2027-05-09","cardio":"45 min/week, easy","hike":"2 h/week, easy","strength":"Mobility only","pack":"No pack"}'::jsonb, 20941),
  ('training', 'milestone', 'Boots bought and fitted', 'Half a size up, fitted late in the day with trek socks on.', '2027-01-18'::date, '{}'::jsonb, 20836),
  ('training', 'milestone', 'First hike with a 10 lb pack', null, '2027-02-13'::date, '{}'::jsonb, 20862),
  ('training', 'milestone', '50 miles in the boots', 'The number that decides whether Nepal hurts.', '2027-03-13'::date, '{}'::jsonb, 20890),
  ('training', 'milestone', 'First 15 km day with 15 lb', null, '2027-03-20'::date, '{}'::jsonb, 20897),
  ('training', 'milestone', 'Test-trek weekend in the mountains', 'Smokies or North Georgia. Two 15–20 km days of real climbing, back to back.', '2027-04-17'::date, '{}'::jsonb, 20925),
  ('training', 'milestone', 'Back-to-back 20 km days with 20 lb', null, '2027-04-24'::date, '{}'::jsonb, 20932),
  ('training', 'milestone', 'Duffel and daypack packed', null, '2027-05-08'::date, '{}'::jsonb, 20946),
  ('training', 'milestone', 'Fly to Kathmandu', null, '2027-05-10'::date, '{}'::jsonb, 20948)
)
insert into public.ebc_items (section, kind, title, body, due, data, sort, done, created_by, updated_by)
select i.section, i.kind, i.title, i.body, i.due, i.data, i.sort, false, 'Adam', 'Adam'
from incoming i
where not exists (
  select 1 from public.ebc_items e
   where e.kind = i.kind and e.title is not distinct from i.title
     and e.section = i.section
);

-- ── 2. archive the five old training checklists ────────────────────────────
-- Their content now lives in the phase targets and the exercise regimen. Nothing
-- is deleted here: the lists and their items simply stop appearing in the app.
update public.ebc_lists
   set section = 'training-archive', updated_at = now()
 where section = 'training' and kind = 'check';

update public.ebc_items
   set section = 'training-archive', updated_at = now()
 where section = 'training'
   and kind not in ('phase', 'milestone', 'card')
   and list_id in (select id from public.ebc_lists where section = 'training-archive');

-- ── 3. refresh the wording of one training task ────────────────────────────
update public.ebc_items
   set title = 'Tune the five phases and the exercise list for all three of us',
       body  = 'The starting point is on the Training page: Program for the phases, Regimen for the exercises.',
       updated_at = now()
 where kind = 'task'
   and title = 'Draft the five-phase training plan for all three of us';

commit;

-- ── check: what the Training page will now show ────────────────────────────
select kind, count(*) as n
  from public.ebc_items
 where section in ('training', 'training-regimen')
 group by kind
 order by kind;

-- ── later, once you are happy, this throws the archived lists away for good:
-- delete from public.ebc_lists where section = 'training-archive';
