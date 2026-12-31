/* First-run content. Loaded into the database once, on the very first sign-in; after that it's all editable. */
(function () {
  const ck = (title, body, extra) => Object.assign({ title, body: body || null }, extra || {});
  const pk = (title, weight, body, buy) => ({ kind: 'pack', title, body: body || null, data: Object.assign(weight ? { weight } : {}, buy ? { buy } : {}) });
  const task = (title, owner, due, body, tag) => ({ kind: 'task', title, owner, due, body: body || null, status: 'todo', data: tag ? { tag } : {} });
  const bud = (title, pp, body, extra) => ({ kind: 'budget', title, body: body || null, data: Object.assign({ pp }, extra || {}) });
  // training: the master regimen, its phases and its milestones
  const ex = (group, title, data, body, url) => ({ section: 'training-regimen', kind: 'exercise', title, body: body || null, url: url || null, data: Object.assign({ group }, data) });
  const reps = (sets, lo, hi, load, perSide) => ({ metric: 'reps', sets, lo, hi: hi || null, load: load || null, perSide: !!perSide });
  const hold = (sets, lo, hi, perSide) => ({ metric: 'hold', sets, lo, hi: hi || null, perSide: !!perSide });
  const sess = (startWk, endWk, unit, load) => ({ metric: 'session', startWk: startWk || null, endWk: endWk || null, unit: unit || 'min', load: load || null });
  const phase = (title, start, end, body, t) => ({ section: 'training', kind: 'phase', title, due: start, body, sort: Date.parse(start) / 864e5, data: Object.assign({ end }, t) });
  const mile = (title, due, body) => ({ section: 'training', kind: 'milestone', title, due, body: body || null, sort: Date.parse(due) / 864e5, data: {} });

  const lists = [
    { section: 'tasks', title: 'Bookings & admin', owner: 'Larbi', kind: 'task', sort: 1, items: [
      task('Tell NHT the new dates (Mother\'s Day): Day 1 = Wed May 12, depart Sat May 29', 'Larbi', '2026-12-31', 'Same 18-day itinerary, shifted one day later.'),
      task('Send NHT the open questions (price, rooms for 3, airport, guide, payment terms)', 'Larbi', '2027-01-05', 'See the Trekking company page.'),
      task('Book international flights for all three, one booking', 'Larbi', '2027-01-10', 'Out Mon May 10 (land May 12) · back Sat May 29.'),
      task('Pay the NHT deposit', 'Larbi', '2027-01-15'),
      task('Buy travel insurance: trekking to 6,000 m and helicopter evacuation', 'Larbi', '2027-01-31'),
      task('Check all three passports are valid past Nov 30, 2027', 'Larbi', '2026-12-31', 'Nepal requires 6 months of validity on arrival.'),
      task('Book a travel clinic visit for all three', 'Larbi', '2027-01-31', 'Diamox, azithromycin, vaccines.'),
      task('Reconfirm with NHT: Lukla airport, guide name, pickup time', 'Larbi', '2027-04-15'),
      task('Cash: clean US dollar bills (visa + rupees for the trail)', 'Larbi', '2027-05-01'),
    ] },
    { section: 'tasks', title: 'Training program', owner: 'Adam', kind: 'task', sort: 2, items: [
      task('Tune the five phases and the exercise list for all three of us', 'Adam', '2027-01-05', 'The starting point is on the Training page: Program for the phases, Regimen for the exercises.'),
      task('Find Orlando spots for stairs and hills (garages, stadium, Sugarloaf Mountain)', 'Adam', '2027-01-10', null, 'research'),
      task('Plan a test-trek weekend in March or April (Smokies or North Georgia)', 'Adam', '2027-02-01', 'Two back-to-back 15–20 km days of real climbing.', 'research'),
      task('Get everyone logging sessions in the Training log', 'Adam', '2027-01-15'),
    ] },
    { section: 'tasks', title: 'Clothing & medication', owner: 'Norah', kind: 'task', sort: 3, items: [
      task('Research the layering system and what each of us needs to buy', 'Norah', '2027-01-15', null, 'research'),
      task('Boots for all three: fitted at an outfitter, bought by mid-Feb', 'Norah', '2027-02-15', 'Need 50+ miles of breaking in.'),
      task('Build the medication kit and the questions for the doctor', 'Norah', '2027-01-20', null, 'research'),
      task('Research water purification: tablets vs SteriPen vs filter', 'Norah', '2027-02-01', null, 'research'),
      task('Confirm the Lukla baggage limit with NHT and plan duffel weights', 'Norah', '2027-03-01', null, 'research'),
      task('Order the rest of the buy-at-home gear', 'Norah', '2027-03-15'),
    ] },

    { section: 'operator', title: 'Questions for Nepal Hiking Team', kind: 'check', sort: 1, items: [
      ck('Is $1,605 before or after the $240 for the changes?', 'If it already includes them, the total is $4,815, not $5,055.'),
      ck('Rooms on the trek for three people: a triple room, or a single supplement?'),
      ck('Lukla airport in writing: Kathmandu or Ramechhap?', 'The email says Kathmandu in May; their terms say Ramechhap in peak season.'),
      ck('Guide: name, licence, first-aid certificate, years in the Khumbu'),
      ck('Satellite phone or radio? Written evacuation procedure?'),
      ck('Deposit amount, balance due date, cancellation and refund terms'),
      ck('Nepal Tourism Board and TAAN registration numbers'),
      ck('Group-of-three discount?'),
      ck('Lukla baggage limit per person, and the duffel size'),
      ck('Sleeping bag temperature rating'),
      ck('Can we confirm the new dates (Day 1 = May 12)?'),
    ] },

    { section: 'budget', title: 'Budget (per person)', kind: 'budget', sort: 1, items: [
      bud('International flights', 1300, 'Estimate until booked', { status: 'estimate' }),
      bud('Nepal Hiking Team package', 1685, '$1,605 + $80 share of the $240 extras', { status: 'quoted' }),
      bud('Travel insurance (6,000 m + heli evac)', 200, null, { status: 'estimate' }),
      bud('Gear bought at home', 450, 'NHT lends the down jacket, sleeping bag and duffel', { status: 'estimate' }),
      bud('Tips: guide and porters', 200, null, { status: 'estimate' }),
      bud('Nepal visa (30 days)', 50, 'Cash on arrival', { status: 'quoted' }),
      bud('Trail extras: water, showers, charging, Wi-Fi, snacks', 270, null, { status: 'estimate' }),
      bud('Kathmandu lunches, dinners and sightseeing', 150, 'Hotel breakfast is included', { status: 'estimate' }),
      bud('Helicopter reserve if the Lukla flight is cancelled', 375, 'Only if needed. Keep the cash unspent', { status: 'estimate', reserve: true }),
    ] },

    /* Packing: Nepal Hiking Team's equipment checklist (nepalhikingteam.com/equipment-checklist), with where to buy each item. */
    { section: 'packing', title: 'General', owner: null, kind: 'pack', sort: 1, items: [
      pk('Duffel or rucksack bag (NHT provides a 70 L duffel)', 0, null, 'nht'), pk('Day pack, 20–22 L', 0, null, 'home'), pk('Down jacket (LOANED by NHT, returned after)', 0, null, 'nht'), pk('Four-season sleeping bag, −20 °C (LOANED by NHT, returned after)', 0, null, 'nht'), pk('Sleeping-bag liner (not in NHT\'s list, but their bag comes without one)', 0, null, 'home'), pk('Bag covers (rain covers)', 0, null, 'nepal') ] },
    { section: 'packing', title: 'Head', owner: null, kind: 'pack', sort: 2, items: [
      pk('Sun hat or scarf', 0, null, 'nepal'), pk('Light balaclava or warm fleece hat', 0, null, 'nepal'), pk('Sunglasses with UV protection', 0, null, 'home'), pk('Headband or ear covers', 0, null, 'nepal') ] },
    { section: 'packing', title: 'Feet', owner: null, kind: 'pack', sort: 3, items: [
      pk('Thin, lightweight inner socks', 0, null, 'home'), pk('Thick, warm wool hiking socks', 0, null, 'home'), pk('Hiking boots, insulated and waterproof (break them in)', 0, null, 'home'), pk('Camp shoes (sneakers or sandals)', 0, null, 'home'), pk('Gaiters', 0, null, 'nepal'), pk('Spare laces', 0, null, 'home'), pk('Microspikes (optional, winter only)', 0, null, 'nepal') ] },
    { section: 'packing', title: 'Hands', owner: null, kind: 'pack', sort: 4, items: [
      pk('Lightweight gloves', 0, null, 'home'), pk('Heavyweight gloves or mittens', 0, null, 'home'), pk('Hand warmers (optional)', 0, null, 'nepal') ] },
    { section: 'packing', title: 'Lower body', owner: null, kind: 'pack', sort: 5, items: [
      pk('Underwear', 0, null, 'home'), pk('Hiking shorts', 0, null, 'home'), pk('Lightweight long pants', 0, null, 'home'), pk('Thermal bottoms, light and expedition weight', 0, null, 'home'), pk('Fleece pants', 0, null, 'nepal'), pk('Waterproof shell pants', 0, null, 'nepal') ] },
    { section: 'packing', title: 'Upper body', owner: null, kind: 'pack', sort: 6, items: [
      pk('T-shirts', 0, null, 'home'), pk('Thermal tops, light and expedition weight', 0, null, 'home'), pk('Fleece jacket', 0, null, 'nepal'), pk('Waterproof shell jacket', 0, null, 'home'), pk('Fleece wind-stopper jacket (optional)', 0, null, 'nepal'), pk('Insulated vest', 0, null, 'nepal') ] },
    { section: 'packing', title: 'Accessories', owner: null, kind: 'pack', sort: 7, items: [
      pk('First-aid kit (NHT\'s guide carries a basic one)', 0, null, 'home'), pk('Large plastic bags', 0, null, 'nepal'), pk('Trekking poles', 0, null, 'nepal'), pk('Toiletries: small wash towel and toilet paper', 0, null, 'nepal'), pk('Lip balm', 0, null, 'home'), pk('Dry bags or Ziploc bags', 0, null, 'home'), pk('Earplugs', 0, null, 'home') ] },
    { section: 'packing', title: 'Electronics', owner: null, kind: 'pack', sort: 8, items: [
      pk('Headlamp with spare batteries', 0, null, 'home'), pk('Extra batteries / power bank', 0, null, 'home'), pk('Chargers for devices', 0, null, 'home'), pk('Travel adapter, plug types C, D, M', 0, null, 'home'), pk('Camera with extra memory cards', 0, null, 'home') ] },
    { section: 'packing', title: 'Food & water', owner: null, kind: 'pack', sort: 9, items: [
      pk('Snacks and energy bars', 0, null, 'home'), pk('Water bottles', 0, null, 'home'), pk('Water purification tablets (optional, NHT provides on request)', 0, null, 'nht') ] },
    { section: 'packing', title: 'Toiletries', owner: null, kind: 'pack', sort: 10, items: [
      pk('Personal care kit: toothbrush and paste, soap, nail cutter, small mirror', 0, null, 'home'), pk('Sunscreen, high SPF', 0, null, 'home'), pk('Moisturiser', 0, null, 'home') ] },
    { section: 'packing', title: 'Personal hygiene', owner: null, kind: 'pack', sort: 11, items: [
      pk('Wet wipes / baby wipes', 0, null, 'home'), pk('Tissues / toilet roll', 0, null, 'nepal'), pk('Antibacterial hand wash', 0, null, 'nepal'), pk('Blister plasters / moleskin', 0, null, 'home'), pk('Portable hand sanitizer', 0, null, 'home') ] },
    { section: 'packing', title: 'Additional', owner: null, kind: 'pack', sort: 12, items: [
      pk('Maps and trail guide (NHT gives everyone a pocket map)', 0, null, 'nht'), pk('Notebook and pen', 0, null, 'home') ] },
    { section: 'packing', title: 'Documents & money', owner: null, kind: 'pack', sort: 13, items: [
      pk('Passport (valid past Nov 30, 2027)', 0), pk('$50 cash per person for the visa', 0), pk('Clean US dollar bills for exchange', 0),
      pk('Insurance card + 24-hour phone number on paper', 0), pk('Copies of passport, insurance and flights (paper + emailed)', 0), pk('Credit card', 0), pk('Spare passport photos ×4', 0) ] },

    { section: 'medical', title: 'Medication kit', owner: 'Norah', kind: 'check', sort: 1, items: [
      ck('Acetazolamide (Diamox), ask the doctor', 'Prescription. Dose and when to start come from the doctor.'), ck('Azithromycin (traveller\'s diarrhoea), ask the doctor', 'Prescription.'),
      ck('Ibuprofen'), ck('Acetaminophen (Tylenol)'), ck('Loperamide (Imodium)'), ck('Oral rehydration salts'), ck('Electrolyte tablets'),
      ck('Antacids'), ck('Antihistamine'), ck('Throat lozenges (Khumbu cough)'), ck('Saline nasal spray (dry air)'), ck('Eye drops'),
      ck('Blister kit: Compeed, Leukotape, small scissors'), ck('Plasters, tape, antiseptic wipes'), ck('Water purification tablets'),
      ck('Fingertip pulse oximeter (NHT carries one too)'), ck('Each person\'s own prescriptions plus spares'), ck('Emergency altitude meds, if the doctor advises') ] },
    { section: 'medical', title: 'Questions for the doctor', owner: 'Norah', kind: 'check', sort: 2, items: [
      ck('Diamox: should we take it, what dose, when to start, any sulfa concerns?'), ck('Antibiotic for traveller\'s diarrhoea: which one, and when to use it'),
      ck('Should we carry dexamethasone or nifedipine for emergencies?'), ck('Vaccines: Hep A, typhoid, Tdap; do we need Hep B or rabies?'),
      ck('Anything about our own health history and altitude?') ] },
    { section: 'medical', title: 'Vaccines', owner: 'Norah', kind: 'pack', sort: 3, items: [
      pk('Hepatitis A', 0), pk('Typhoid', 0), pk('Tdap (tetanus) up to date', 0), pk('Flu shot', 0), pk('Hepatitis B (ask)', 0), pk('Rabies (ask)', 0) ] },

    { section: 'food', title: 'Snacks to bring from home', owner: 'Norah', kind: 'pack', sort: 1, items: [
      pk('Protein bars ×12 each', 720), pk('Trail mix', 500), pk('Nut butter packets ×10 each', 320), pk('Jerky', 200), pk('Chocolate', 300), pk('Electrolyte drink tablets', 150) ] },
  ];

  const items = [
    { section: 'board', kind: 'message', title: null, body: 'Welcome to our EBC planning hub! Adam: training. Norah: clothing and medication. I\'ll handle flights, NHT and bookings. Post questions here, and add links and photos anywhere.', data: { pinned: true } },

    // ── the master training regimen ──────────────────────────────────────
    ex('hike', 'Incline treadmill or Stairmaster', sess(60, 120, 'min', '8–12% incline, hands off the rails'), 'The steadiest way to get vertical in Florida. Conversation pace: if you can\'t talk, slow down.'),
    ex('hike', 'Outdoor hiking', sess(2, 6, 'h', 'Real ground, in the boots'), 'Time on your feet is the whole point. Parking garages, Sugarloaf Mountain, anywhere with a slope.'),
    ex('hike', 'Consecutive-day outdoor hiking', sess(null, null, 'h', 'Two days back to back, every other weekend'), 'Walking tired is the skill the trek actually asks for. From Phase 3 on, this is the most useful session of the week.'),

    ex('strength', 'Weighted backpack treadmill / Stairmaster', sess(20, 45, 'min', '10 lb → 20 lb in the pack'), 'Same machine, now with the pack you\'ll carry. Add weight before you add speed.'),
    ex('strength', 'Weighted backpack outdoor hiking', sess(1, 4, 'h', '10 lb → 20 lb in the pack'), 'The closest thing to a trek day. Use the actual daypack and the actual boots.'),
    ex('strength', 'Romanian deadlifts', reps(3, 20, 30, 'Light bar or dumbbells'), 'Hamstrings and glutes for the long climbs. Hinge at the hip, back flat, slow on the way down.', 'https://www.youtube.com/watch?v=hQgFixeXdZo'),
    ex('strength', 'Bird dogs', reps(3, 20, 30, 'Bodyweight, slow and steady', true), 'Keeps the trunk quiet when the pack pulls you around.', 'https://www.youtube.com/watch?v=ZdAHe9_HeEw'),
    ex('strength', 'Front plank', hold(3, 45, 90), 'Build the hold rather than the number of sets.'),
    ex('strength', 'Side plank', hold(3, 30, 60, true), 'Hips for the sidehill traverses above Namche.', 'https://www.youtube.com/watch?v=0M-erHBl48U'),
    ex('strength', 'Hip adductor machine', reps(3, 30, 50, 'The lightest plate you can still feel'), 'Stabilises the knee on rocky, uneven ground.', 'https://www.youtube.com/watch?v=SeB0Bvn9YnQ'),
    ex('strength', 'Calf raises', reps(4, 50, 100, 'Bodyweight first; add the pack before dumbbells'), 'The highest-rep thing we do. Calves carry you up the steps to Namche and absorb every one on the way down.'),

    ex('dynamic', '90/90 hip switches', reps(2, 10, 15, null, true), 'Floor, both knees bent, rotate side to side under control.', 'https://www.youtube.com/watch?v=HUZimFZJZWU'),
    ex('dynamic', 'Controlled hip circles', reps(2, 10, null, null, true), 'Slow and deliberate, through the full range.', 'https://www.youtube.com/watch?v=zbH4XmSREoc'),
    ex('dynamic', 'Lateral lunges', reps(2, 10, 12, null, true), 'Wakes up the adductors before they have to work.', 'https://www.youtube.com/watch?v=vwK7vZNQwUI'),
    ex('dynamic', 'Open-book rotations', reps(2, 10, null, null, true), 'Side-lying, open the top arm and follow it with your eyes.', 'https://www.youtube.com/watch?v=rKk4lgcQ6dE'),

    ex('static', 'Hip flexor stretch', hold(2, 45, 60, true), 'Undoes the desk and the climbing.', 'https://www.youtube.com/watch?v=8AI8EyUk-eM'),
    ex('static', 'Pigeon pose', hold(2, 60, 90, true), 'Glutes and outer hip. Breathe, don\'t force it.', 'https://www.youtube.com/watch?v=zuYbjkuKLKY'),
    ex('static', 'Calf stretches', hold(2, 45, 60, true), 'Straight knee first, then bent knee for the soleus.', 'https://www.youtube.com/watch?v=TXVLJ3WH8Zg'),
    ex('static', 'Hamstring stretches', hold(2, 45, 60, true), 'Gentle. Long and loose beats short and heroic.', 'https://www.youtube.com/watch?v=yT4mIxlAklo'),

    // ── phases: each one is a bar on the timeline ────────────────────────
    phase('Phase 1 · Base', '2026-12-21', '2027-01-31', 'Build the habit and a clean aerobic base. No pack yet, no heroics. Get the boots and start putting miles in them.',
      { cardio: '60 min/week', hike: '2 h/week', strength: '2 × /week', pack: 'No pack' }),
    phase('Phase 2 · Build', '2027-02-01', '2027-02-28', 'Longer sessions, and the pack appears. Strength reps climb; the weight does not.',
      { cardio: '80 min/week', hike: '3 h/week', strength: '2 × /week', pack: '10 lb' }),
    phase('Phase 3 · Load', '2027-03-01', '2027-04-04', 'Back-to-back weekend days become the point. Full pack weight on at least one hike a week.',
      { cardio: '100 min/week', hike: '4–5 h/week', strength: '3 × /week', pack: '15 lb' }),
    phase('Phase 4 · Peak', '2027-04-05', '2027-05-02', 'The biggest weeks of the plan, including a real test-trek weekend in the mountains.',
      { cardio: '120 min/week', hike: '6 h/week', strength: '2 × /week', pack: '20 lb' }),
    phase('Phase 5 · Taper', '2027-05-03', '2027-05-09', 'Easy walking only. Nothing heavy, nothing new, nothing you have never done before. Sleep and pack.',
      { cardio: '45 min/week, easy', hike: '2 h/week, easy', strength: 'Mobility only', pack: 'No pack' }),

    // ── milestones: add, move or delete these freely ─────────────────────
    mile('Boots bought and fitted', '2027-01-18', 'Half a size up, fitted late in the day with trek socks on.'),
    mile('First hike with a 10 lb pack', '2027-02-13'),
    mile('50 miles in the boots', '2027-03-13', 'The number that decides whether Nepal hurts.'),
    mile('First 15 km day with 15 lb', '2027-03-20'),
    mile('Test-trek weekend in the mountains', '2027-04-17', 'Smokies or North Georgia. Two 15–20 km days of real climbing, back to back.'),
    mile('Back-to-back 20 km days with 20 lb', '2027-04-24'),
    mile('Duffel and daypack packed', '2027-05-08'),
    mile('Fly to Kathmandu', '2027-05-10'),
  ];

  window.EBC_SEED = { lists, items };
})();
