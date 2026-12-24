/* First-run content. Loaded into the database once, on the very first sign-in; after that it's all editable. */
(function () {
  const ck = (title, body, extra) => Object.assign({ title, body: body || null }, extra || {});
  const pk = (title, weight, body) => ({ kind: 'pack', title, body: body || null, data: weight ? { weight } : {} });
  const task = (title, owner, due, body, tag) => ({ kind: 'task', title, owner, due, body: body || null, status: 'todo', data: tag ? { tag } : {} });
  const bud = (title, pp, body, extra) => ({ kind: 'budget', title, body: body || null, data: Object.assign({ pp }, extra || {}) });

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
      task('Draft the five-phase training plan for all three of us', 'Adam', '2027-01-05', 'Starting point is on the Training page. Make it ours.'),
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

    { section: 'training', title: 'Phase 1 · Base (Dec – mid Jan)', owner: 'Adam', kind: 'check', sort: 1, items: [
      ck('Walk 45–60 min, 4× a week, treadmill at 8–10% incline'), ck('Strength 2× a week: squats, lunges, step-ups, calf raises, planks'), ck('One weekend walk of 5–8 km, no pack') ] },
    { section: 'training', title: 'Phase 2 · Build (mid Jan – Feb)', owner: 'Adam', kind: 'check', sort: 2, items: [
      ck('Stairs 2× a week, 25–35 min continuous'), ck('Weekend hike of 10–14 km with a 10 lb pack'), ck('Boots arrive: start logging miles in them') ] },
    { section: 'training', title: 'Phase 3 · Load (Mar – early Apr)', owner: 'Adam', kind: 'check', sort: 3, items: [
      ck('Weekend hike of 15–20 km with 15–20 lb'), ck('StairMaster up to 45 min'), ck('Back-to-back Saturday + Sunday walks') ] },
    { section: 'training', title: 'Phase 4 · Peak (Apr)', owner: 'Adam', kind: 'check', sort: 4, items: [
      ck('Two days in a row of 18–22 km with 20 lb, twice this month'), ck('Test-trek weekend in the mountains'), ck('Boots fully broken in') ] },
    { section: 'training', title: 'Phase 5 · Taper (first week of May)', owner: 'Adam', kind: 'check', sort: 5, items: [
      ck('Easy walking only. Nothing heavy, nothing new'), ck('Pack early, before graduation weekend') ] },

    { section: 'packing', title: 'Clothing', owner: 'Norah', kind: 'pack', sort: 1, items: [
      pk('Merino base-layer tops ×2–3', 600), pk('Merino base-layer bottoms ×2', 350), pk('Trekking shirts ×2 (quick-dry)', 300),
      pk('Trekking pants ×2', 700), pk('Fleece mid-layer', 450), pk('Light synthetic puffy (optional, NHT lends the big down jacket)', 400),
      pk('Waterproof shell jacket', 400), pk('Rain pants', 300), pk('Underwear ×4–5 (merino or synthetic)', 250),
      pk('Warm camp clothes for evenings and sleeping', 600), pk('Warm hat (beanie)', 80), pk('Sun hat or cap', 80), pk('Buff ×2', 80),
      pk('Glove liners', 50), pk('Insulated gloves or mittens', 200) ] },
    { section: 'packing', title: 'Footwear', owner: 'Norah', kind: 'pack', sort: 2, items: [
      pk('Hiking boots, waterproof, broken in for 50+ miles', 1400), pk('Merino hiking socks ×4–5', 400), pk('Liner socks ×2', 80),
      pk('Camp shoes or sandals for the teahouse evenings', 400), pk('Gaiters (optional)', 200) ] },
    { section: 'packing', title: 'Sleeping', owner: 'Norah', kind: 'pack', sort: 3, items: [
      pk('Sleeping bag liner, silk or fleece (adds warmth and hygiene)', 300), pk('Earplugs and eye mask', 30), pk('Small inflatable pillow (optional)', 100),
      pk('Sleeping bag (LOANED by NHT)', 0), pk('Down jacket (LOANED by NHT)', 0) ] },
    { section: 'packing', title: 'Daypack (you carry it)', owner: 'Norah', kind: 'pack', sort: 4, items: [
      pk('Daypack 30–35 L with rain cover', 1100), pk('Water bottles 1 L ×2, plus insulated sleeves', 300), pk('Trekking poles', 500),
      pk('Sunglasses, category 3–4', 40), pk('Headlamp plus spare batteries', 120), pk('Snacks for the day', 300), pk('Sunscreen SPF 50 and lip balm', 120),
      pk('Toilet paper and zip bags', 100), pk('Hand sanitizer', 60) ] },
    { section: 'packing', title: 'Electronics', owner: 'Norah', kind: 'pack', sort: 5, items: [
      pk('Phone and cable', 250), pk('Power bank 20,000 mAh', 400), pk('Plug adapter (Nepal: types C, D, M)', 60), pk('Camera (optional)', 500),
      pk('Keep batteries in your sleeping bag at night (the cold drains them)', 0) ] },
    { section: 'packing', title: 'Toiletries', owner: 'Norah', kind: 'pack', sort: 6, items: [
      pk('Toothbrush and toothpaste', 100), pk('Biodegradable soap', 80), pk('Quick-dry towel', 200), pk('Wet wipes', 250), pk('Moisturiser (the air is very dry)', 80) ] },
    { section: 'packing', title: 'Documents & money', owner: 'Larbi', kind: 'pack', sort: 7, items: [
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
  ];

  window.EBC_SEED = { lists, items };
})();
