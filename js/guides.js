/* Section guides. Each returns HTML; `t` gives trip dates computed from the start date. */
(function () {
  const g = {};

  g.flights = (t) => `
    <div class="callout warn">
      <h4>Why the dates moved</h4>
      <p>Sunday May 9, 2027 is <strong>Mother's Day</strong>, so you leave Monday instead. Everything shifts one day later and the itinerary stays the same: leave <strong>${t.leave}</strong>, land <strong>${t.day(1)}</strong> (that's the +2 on flight listings), fly home <strong>${t.day(18)}</strong>. Change the Day 1 date in Settings and every date on the site updates.</p>
    </div>
    <div class="grid2">
      <div class="panel">
        <h4>Search your dates</h4>
        <p class="muted">3 adults, round trip. Both links open Google Flights with the dates filled in.</p>
        <p><a class="btn" target="_blank" rel="noopener" href="${t.gf('MCO')}">Orlando (MCO) → Kathmandu</a></p>
        <p><a class="btn ghost" target="_blank" rel="noopener" href="${t.gf('MIA')}">Miami (MIA) → Kathmandu</a></p>
      </div>
      <div class="panel">
        <h4>What a good ticket looks like</h4>
        <ul class="ticks">
          <li><strong>Lands on ${t.day(1, true)}</strong> (+2 days). Any earlier is an extra hotel night; any later eats your rest day.</li>
          <li><strong>All three on one booking</strong>, so a missed connection is the airline's problem to rebook.</li>
          <li><strong>Layovers of 2 hours or more</strong>, and no overnight layover unless the airline pays for the hotel.</li>
          <li><strong>Leaves Kathmandu ${t.day(18, true)}</strong>, any time that day.</li>
          <li><strong>Checked bag included.</strong> Your main suitcase stays at the Kathmandu hotel during the trek.</li>
        </ul>
      </div>
    </div>
    <h3>Routes that work</h3>
    <table class="tbl">
      <thead><tr><th>From</th><th>Airline</th><th>Via</th><th>Stops</th><th>Notes</th></tr></thead>
      <tbody>
        <tr><td>Orlando</td><td>Emirates</td><td>Dubai</td><td>1</td><td>Emirates flies Orlando–Dubai nonstop. The best option if the price is close.</td></tr>
        <tr><td>Miami</td><td>Qatar Airways</td><td>Doha</td><td>1</td><td>Doha is an easy, comfortable transfer.</td></tr>
        <tr><td>Miami</td><td>Turkish Airlines</td><td>Istanbul</td><td>1</td><td>Often the cheapest.</td></tr>
        <tr><td>Orlando</td><td>Qatar / Turkish / Etihad</td><td>A US hub, then the Gulf or Istanbul</td><td>2</td><td>Longer, but saves the drive.</td></tr>
      </tbody>
    </table>
    <p class="muted">Kathmandu has no nonstop flights from North America. Budget about <strong>$1,200–1,700 per person</strong> round trip in economy; the plan assumes $1,300. Miami only wins if it's about $150+ per person cheaper, because otherwise the 3.5-hour drive and parking eat the saving.</p>
    <h3>Time zones</h3>
    <p>Nepal is <strong>9 h 45 m ahead</strong> of Orlando in May. Leaving ${t.leave} evening with ~28 hours of travel puts you in Kathmandu about midday ${t.day(1, true)}. On the way home you get the time back: you leave ${t.day(18, true)} and land the same day or the next.</p>`;

  g.operator = (t) => `
    <div class="grid2">
      <div class="panel">
        <h4>Nepal Hiking Team</h4>
        <p>Kathmandu-based company (Nayabazar 16), booked direct, not through a reseller.</p>
        <p><strong>Ganga Raj Thapa</strong>, co-founder and managing director<br>
        <a href="mailto:sales@nepalhikingteam.com">sales@nepalhikingteam.com</a> · +977-01-4389212<br>
        <a href="https://www.nepalhikingteam.com" target="_blank" rel="noopener">nepalhikingteam.com</a></p>
        <p class="muted">Mobile numbers are in Larbi's email from Ganga.</p>
      </div>
      <div class="panel">
        <h4>The price</h4>
        <table class="tbl compact">
          <tr><td>Private EBC trek, extended</td><td class="r">$1,605 × 3</td></tr>
          <tr><td>Extra trekking day (Day 12)</td><td class="r">$60 × 3</td></tr>
          <tr><td>Extra Kathmandu night, triple room</td><td class="r">$60</td></tr>
          <tr class="sum"><td>Total for three</td><td class="r">$5,055</td></tr>
        </table>
        <p class="muted">Ask NHT whether the $1,605 already includes the $240 for the changes. If it does, the total is $4,815.</p>
      </div>
    </div>
    <h3>What Larbi asked for, and what they said</h3>
    <ul class="ticks">
      <li><strong>A slower walk out.</strong> Done: Days 11–13 became four days, adding a night at Tengboche. +$60 per person.</li>
      <li><strong>An extra Kathmandu buffer night.</strong> Done: three nights after the trek, one triple room at Woodapple Hotel &amp; Spa or Kathmandu Suite Home. +$60.</li>
      <li><strong>Lukla flights.</strong> They expect to fly directly from Kathmandu in May. If the return flight is cancelled, shared helicopter seats cost about $350–400 per person extra.</li>
    </ul>
    <div class="grid2">
      <div><h3>Included</h3><ul class="ticks">
        <li>All ground transport in private vehicles, including airport transfers</li>
        <li>Five nights in a 3-star Kathmandu hotel with breakfast</li>
        <li>Three meals a day on the trek, plus tea, coffee and seasonal fruit</li>
        <li>Twin-share lodges. Private bathrooms with hot showers in Phakding, Namche and Lukla</li>
        <li>One guide and two porters, including their pay, food, lodging, gear and insurance</li>
        <li>Round-trip Lukla flights with transfers</li>
        <li>Loaned down jacket, sleeping bag and duffel</li>
        <li>Map and a trip certificate</li>
        <li>First-aid kit with a pulse oximeter</li>
        <li>Evacuation <em>coordination</em> (your insurance pays for the helicopter)</li>
        <li>All permits, taxes and service charges</li>
      </ul></div>
      <div><h3>Not included</h3><ul class="crosses">
        <li>Travel insurance covering high-altitude trekking and helicopter evacuation</li>
        <li>International flights and the Nepal visa</li>
        <li>Lunch and dinner in Kathmandu</li>
        <li>Bottled water, soft drinks and other drinks</li>
        <li>Snacks and personal spending</li>
        <li>Hot showers outside Phakding, Namche and Lukla</li>
        <li>Personal trekking gear</li>
        <li>Wi-Fi and phone on the trek</li>
        <li>An extra porter, horses, or a helicopter beyond the plan</li>
        <li>Tips for the guide, porters and drivers</li>
      </ul></div>
    </div>`;

  /* Training page copy. Every one of these is editable in the app; what's here is
     only the starting text, used until somebody overrides it. Light markdown:
     a blank line starts a paragraph, `## ` a heading, `- ` a bullet, **bold** bold. */
  g.trainingCopy = {
    'regimen.lede': 'Everything on this page turns into a checklist when you log a session. Keep the **strength** weights light and chase the rep count instead — somewhere between **20 and 100 reps** a set. If you can\'t reach 20 clean reps, the weight is too heavy.',
    'group.hike': 'The engine. Time on your feet beats speed, and back-to-back days beat one heroic effort.',
    'group.strength': 'Light weight, very high reps. We are training muscular endurance for twelve days of walking, not a one-rep max.',
    'group.mobility': 'Five to eight minutes at each end of a session. This is what keeps the hips moving and stops the next day hurting — it is not optional padding.',
    'sub.dynamic': 'Before you start, to open the hips up while they are cold. Keep it moving; don\'t hold.',
    'sub.static': 'Straight after you finish, while you are still warm. Hold and breathe, never bounce.',
    'training.notes': `What you're training for: **twelve days in a row of 3–8 hours on your feet**, on rocky trail, carrying a daypack, with less oxygen each day. It's slow. Time on your feet beats speed, and back-to-back days beat one heroic effort.

## Why such high reps

Nothing on this trek asks you to lift something heavy once. It asks your legs to do the same small movement **tens of thousands of times**. So we train muscular endurance: light weight, 20–100 reps. Pick a load you could keep going with, and let the rep count be the hard part.

Long, easy cardio does most of the rest, at a pace where you can hold a conversation — most people go too hard at it. And train in the actual boots, with a 15–20 lb pack, on back-to-back days: blisters found in Florida are blisters that never happen in Nepal.

## Getting vertical in Central Florida

- **Parking garages:** the best hill training in Florida. Walk up and down 6–8 levels repeatedly with your pack on.
- **Stadium stairs:** UCF's stadium, when it's open to the public.
- **Sugarloaf Mountain, Clermont:** the highest point on the Florida peninsula (~95 m). Its roads give real, sustained hills about 40 minutes from Orlando.
- **Incline treadmill and Stairmaster**, 30–60 minutes with the pack, without holding the rails.
- **A test-trek weekend** in March or April: the Smoky Mountains or North Georgia, with two 15–20 km days of real climbing back to back. It's the best rehearsal you can get.

You can't train for altitude in Florida. Accept that and respect the acclimatization days — fitness doesn't predict who gets altitude sickness.`,
  };

  g.packing = (t) => `
    <p class="lead">Two bags: a <strong>duffel</strong> the porters carry (NHT lends it) and a <strong>daypack</strong> you carry. Your suitcase stays at the Kathmandu hotel. Lukla flights usually allow about <strong>15 kg per person including hand luggage</strong>. Confirm with NHT.</p>
    <div class="grid3">
      <div class="panel"><h4>Layering, the core idea</h4><p><strong>Base</strong> (merino against skin) → <strong>mid</strong> (fleece) → <strong>insulation</strong> (down, loaned) → <strong>shell</strong> (wind and rain). Mornings at Lobuche are −10 °C, and middays at Phakding are 20 °C. You add and remove layers all day.</p></div>
      <div class="panel"><h4>Buy at home</h4><p>Anything that has to fit: <strong>boots</strong> (break them in for 50+ miles), socks, base layers, pants, gloves and sunglasses.</p></div>
      <div class="panel"><h4>Don't bring</h4><p>Cotton (it stays wet and cold), jeans, more than 3–4 days of clothes, a hair dryer, or a down jacket and sleeping bag (NHT lends them).</p></div>
    </div>
    <p class="muted">Tick boxes per person: <span class="pill">L</span> Larbi · <span class="pill">A</span> Adam · <span class="pill">N</span> Norah. Add weights (grams) to see each list's total.</p>`;

  g.medical = (t) => `
    <div class="callout danger">
      <h4>The one rule</h4>
      <p>Mild altitude sickness is common and fine. <strong>Confusion, stumbling, breathlessness at rest, or a gurgly wet cough</strong> mean HACE or HAPE, which are emergencies. The treatment is <strong>going down right away</strong>, at night if necessary. The guide decides on descent, never pride.</p>
    </div>
    <h3>Altitude sickness at a glance</h3>
    <table class="tbl">
      <thead><tr><th></th><th>What it feels like</th><th>What to do</th></tr></thead>
      <tbody>
        <tr><td><span class="pill ok">AMS (mild)</span></td><td>Headache plus nausea, tiredness, poor sleep or loss of appetite, usually 6–24 hours after gaining height</td><td>Don't go higher. Rest, drink, take ibuprofen. Usually gone in 1–2 days.</td></tr>
        <tr><td><span class="pill warn">AMS (worsening)</span></td><td>Headache not helped by pills, vomiting, can't eat</td><td>Go down. Tell the guide now.</td></tr>
        <tr><td><span class="pill bad">HACE</span></td><td>Confusion, odd behaviour, can't walk heel to toe in a straight line</td><td>Emergency: descend immediately. Evacuation.</td></tr>
        <tr><td><span class="pill bad">HAPE</span></td><td>Breathless at rest, wet cough, bluish lips, extreme fatigue</td><td>Emergency: descend immediately. Evacuation.</td></tr>
      </tbody>
    </table>
    <div class="grid2">
      <div class="panel"><h4>Before you go (doctor / travel clinic)</h4><ul class="ticks">
        <li><strong>Acetazolamide (Diamox):</strong> prescription only. It helps you acclimatize. Common side effects are tingling fingers, more peeing, and fizzy drinks tasting flat. Ask about it if you have a sulfa allergy.</li>
        <li><strong>Antibiotic for traveller's diarrhoea</strong>, usually azithromycin.</li>
        <li><strong>Ask</strong> whether to carry emergency altitude medicine (dexamethasone, nifedipine).</li>
        <li><strong>Vaccines:</strong> Hepatitis A, typhoid, routine shots (Tdap, MMR, flu). Ask about Hepatitis B and rabies.</li>
        <li><strong>No malaria risk</strong> in Kathmandu or the Khumbu. It's only found in the southern lowlands.</li>
      </ul></div>
      <div class="panel"><h4>On the trail</h4><ul class="ticks">
        <li><strong>Drink 3–4 litres a day</strong>, all of it treated: tablets, a SteriPen or boiled. Never untreated tap or stream water.</li>
        <li><strong>Hand sanitizer before every meal.</strong> Stomach bugs end more treks than altitude does.</li>
        <li><strong>Sun:</strong> UV is roughly 10% stronger per 1,000 m, and snow reflects it. Use SPF 50, SPF lip balm, and category 3–4 glasses.</li>
        <li><strong>Khumbu cough:</strong> the dry, cold air causes it. Pull a buff over your mouth and use lozenges.</li>
        <li><strong>Pulse oximeter:</strong> SpO₂ in the 80s at Dingboche and the 70s–80s at Gorak Shep is common. How you feel, and the trend, matter more than one reading.</li>
      </ul></div>
    </div>
    <h3>Insurance</h3>
    <p>It must <strong>name trekking up to 6,000 m and helicopter evacuation</strong>. Plain travel insurance stops at about 4,500 m, below most of your trek. NHT coordinates a rescue, and your insurer pays for it. Keep the policy number and the 24-hour phone number on paper in every pack.</p>`;

  g.expect = (t) => `
    <div class="grid2">
      <div class="panel"><h4>A typical trail day</h4>
        <ol class="timeline">
          <li><b>6:00</b> Wake up. Fill bottles with hot water. Pack the duffel for the porters.</li>
          <li><b>7:00</b> Breakfast: porridge, eggs, Tibetan bread, tea.</li>
          <li><b>7:30</b> Walk. Mornings are clearest, so this is when the views are.</li>
          <li><b>11:30</b> Lunch at a teahouse on the way.</li>
          <li><b>14:00</b> Arrive. Tea, wash with a bowl of warm water, short acclimatization stroll.</li>
          <li><b>18:00</b> Dinner around the stove in the dining room. Briefing for tomorrow.</li>
          <li><b>20:00</b> Bed. You will be tired.</li>
        </ol></div>
      <div class="panel"><h4>Teahouses</h4><ul class="ticks">
        <li>Simple twin rooms with plywood walls, two beds and a pillow. No heating. Your sleeping bag is what keeps you warm.</li>
        <li>The dining room is the warm place, with a stove fed by yak dung in the evening.</li>
        <li>Toilets are often squat toilets with a bucket. <strong>Bring toilet paper</strong> and hand sanitizer.</li>
        <li>Hot showers cost extra above Namche and get scarcer the higher you go. Wet wipes are your friend.</li>
        <li><strong>Charging</strong> costs a few hundred rupees per device higher up. Bring a power bank.</li>
        <li><strong>Wi-Fi:</strong> lodges sell "Everest Link" cards. Phone signal is patchy above Namche.</li>
      </ul></div>
    </div>
    <h3>Weather in May (approximate)</h3>
    <table class="tbl">
      <thead><tr><th>Where</th><th>Altitude</th><th>Day</th><th>Night</th></tr></thead>
      <tbody>
        <tr><td>Kathmandu</td><td>1,400 m</td><td>~28 °C</td><td>~17 °C</td></tr>
        <tr><td>Lukla / Phakding</td><td>2,650–2,860 m</td><td>~18 °C</td><td>~7 °C</td></tr>
        <tr><td>Namche</td><td>3,440 m</td><td>~15 °C</td><td>~2 °C</td></tr>
        <tr><td>Dingboche</td><td>4,410 m</td><td>~10 °C in sun</td><td>~−5 °C</td></tr>
        <tr><td>Gorak Shep</td><td>5,180 m</td><td>~5 °C in sun</td><td>−10 to −15 °C</td></tr>
      </tbody>
    </table>
    <p class="muted">Before the monsoon, mornings are usually clear, clouds build after noon, and light rain or snow flurries are possible higher up. Sun on you feels warm; shade feels freezing.</p>
    <div class="grid2">
      <div class="panel"><h4>On the trail</h4><ul class="ticks">
        <li><strong>Yak trains have right of way.</strong> Always step to the <strong>uphill side</strong>, never the drop-off side.</li>
        <li>Suspension bridges sway. One group at a time, and let yaks cross first.</li>
        <li>Your guide sets a pace that feels absurdly slow on Day 3 and exactly right on Day 9.</li>
        <li>May is busy but quieter than April. The last two weeks of May are Everest summit season, so Base Camp will be full of climbers.</li>
      </ul></div>
      <div class="panel"><h4>Money</h4><ul class="ticks">
        <li>Bring clean, new US dollar bills. Exchange in Kathmandu.</li>
        <li>Above Namche it's <strong>cash only (rupees)</strong>, and the ATMs at Lukla and Namche are unreliable.</li>
        <li>Budget about $300 each in rupees for water, showers, charging, snacks and drinks.</li>
        <li>Tips at the end are the norm: envelopes for the guide and for each porter.</li>
      </ul></div>
    </div>`;

  g.food = (t) => `
    <div class="grid2">
      <div class="panel"><h4>What you'll eat</h4><ul class="ticks">
        <li><strong>Dal bhat:</strong> lentils, rice, vegetable curry and pickle, with free refills. It's what the guides eat, and the best fuel on the menu.</li>
        <li><strong>Momos:</strong> Tibetan dumplings (vegetable, cheese or potato).</li>
        <li><strong>Sherpa stew (shakpa):</strong> a thick soup of noodles, potato and vegetables.</li>
        <li><strong>Garlic soup:</strong> a trail tradition said to help at altitude. It's warm and salty, either way.</li>
        <li><strong>Breakfast:</strong> porridge, eggs, Tibetan fried bread, pancakes, muesli.</li>
        <li>Pizza, pasta and even apple pie appear on menus. Fun, but dal bhat is the reliable choice.</li>
      </ul></div>
      <div class="panel"><h4>Food rules that keep you on the trail</h4><ul class="ticks">
        <li><strong>Go vegetarian above Namche.</strong> Meat is carried up for days without refrigeration.</li>
        <li><strong>No alcohol above Namche.</strong> It worsens dehydration and altitude sickness. Celebrate in Kathmandu.</li>
        <li>Eat cooked food, peeled fruit, and nothing that has been washed in untreated water.</li>
        <li>Prices rise with every day of walking, because everything is carried up by porter or yak.</li>
        <li>Tea is everywhere. Milk tea, lemon-ginger-honey and black tea count toward your fluids.</li>
      </ul></div>
    </div>
    <h3>Nutrition at altitude</h3>
    <div class="grid3">
      <div class="panel"><h4>Calories</h4><p>Expect to burn <strong>3,500–4,500 kcal a day</strong>. Your appetite will drop above 4,000 m just when you need it most. Eat on a schedule, not by hunger.</p></div>
      <div class="panel"><h4>Carbohydrates</h4><p>Carbs need less oxygen to burn than fat. Rice, potatoes, noodles and bread are exactly right up high.</p></div>
      <div class="panel"><h4>Fluids</h4><p><strong>3–4 litres a day</strong>, plus electrolyte tablets. If your pee is clear, you're drinking enough.</p></div>
    </div>
    <h3>Snacks to bring from home</h3>
    <p>About 1–2 snacks per person per walking day, roughly 25–30 each: protein bars, trail mix, nut butter packets, jerky, chocolate and electrolyte drink tablets. Familiar food is a morale boost at 5,000 m, and it costs a fortune up there.</p>`;

  g.culture = (t) => `
    <div class="grid2">
      <div class="panel"><h4>Do</h4><ul class="ticks">
        <li>Greet people with <strong>"Namaste"</strong>, hands together. Up high, Sherpa people also say <strong>"Tashi delek"</strong>.</li>
        <li>Walk around stupas, mani walls and prayer wheels <strong>clockwise</strong>, keeping them on your right.</li>
        <li>Spin prayer wheels clockwise as you pass.</li>
        <li>Ask before photographing people, especially monks and children.</li>
        <li>Take your shoes off and dress modestly in monasteries. Leave a small donation.</li>
        <li>Accept and give things with your right hand, or with both hands.</li>
      </ul></div>
      <div class="panel"><h4>Don't</h4><ul class="crosses">
        <li>Don't touch anyone's head, or point the soles of your feet at people or altars.</li>
        <li>Don't climb on mani walls or chortens for photos.</li>
        <li>Don't hand out sweets or money to children. It encourages begging.</li>
        <li>Don't show affection in public in villages.</li>
        <li>Don't leave rubbish. Carry out your batteries and wrappers.</li>
      </ul></div>
    </div>
    <h3>Your crew</h3>
    <p>Your guide and two porters are the people who make this possible. A porter may carry 25+ kg up the same trail you're struggling on in trail-running shoes. Learn their names on Day 2, share tea with them, and tip well at the end. A common guideline is to tip about 10–15% of the trek cost, split between the guide and the porters. Ask NHT for their recommendation.</p>
    <p class="muted">Sherpa is an ethnic group, not a job. Your porters may well be Rai or Tamang people from lower valleys.</p>`;

  window.EBC_GUIDES = g;
})();
