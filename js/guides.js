/* Section guides. Each returns HTML; `t` gives trip dates computed from the start date. */
(function () {
  const g = {};

  g.flights = (t) => `
    <div class="grid2">
      <div class="panel">
        <h4>Before we fly</h4>
        <ul class="ticks">
          <li><strong>India e-Visa for all three.</strong> US passports need one for the Delhi stay. Apply 1 to 3 months ahead, and only on the official site: <a href="https://indianvisaonline.gov.in/evisa/" target="_blank" rel="noopener">indianvisaonline.gov.in</a>. Look-alike sites charge extra.</li>
          <li><strong>Nepal visa on arrival</strong>, $50 cash (USD) each for 30 days. Fill in the <a href="https://nepaliport.immigration.gov.np/" target="_blank" rel="noopener">online form</a> no more than 15 days before landing: it's deleted after 15 days. Passports need 6 months' validity and a blank page. NHT's guide: <a href="https://www.nepalhikingteam.com/nepal-visa-information" target="_blank" rel="noopener">Nepal visa information</a>.
            <div class="addr"><small>Local address for the form</small>Woodapple Hotel and Spa · House No 91 · Kaldhara Marga · Ward No 16 · Kathmandu Municipality · Kathmandu District</div></li>
          <li><strong>No visa for Istanbul.</strong> Both changes stay airside; just follow the "Transfer" signs.</li>
          <li><strong>Tell NHT</strong> we land at <strong>06:05</strong> and ask for an early hotel check-in.</li>
          <li><strong>Seats together:</strong> pick them in Turkish's Manage Booking now, and check in online 24 hours before each flight.</li>
          <li><strong>Print every booking</strong> and email a copy to all three of us.</li>
        </ul>
      </div>
      <div class="panel">
        <h4>Bags</h4>
        <ul class="ticks">
          <li><strong>Turkish:</strong> one 23 kg (50 lb) checked bag and one 8 kg cabin bag each.</li>
          <li><strong>IndiGo</strong> to Delhi usually allows less: often 20 kg checked and 7 kg cabin. Check the booking, and pay for extra weight online before the day. It costs far more at the airport.</li>
          <li>Trail clothes come home dirty. Pack them in a separate bag inside the suitcase.</li>
        </ul>
        <h4>Delhi in late May</h4>
        <p>Expect <strong>40 to 45 °C (104 to 113 °F)</strong>. Go out early and after sunset, and rest at the hotel in the afternoon. Close to the Hyatt: Humayun's Tomb, Qutub Minar, Lodhi Garden and Hauz Khas. For Old Delhi and Chandni Chowk, go by Metro or with a guide in the early morning. After two weeks of trail food, start with gentle meals and drink only bottled water.</p>
      </div>
    </div>
    <h3>Time zones</h3>
    <p>Nepal is <strong>9 h 45 m ahead</strong> of Miami in May, and Delhi is 9 h 30 m ahead (15 minutes behind Kathmandu). Leaving Miami at 22:30 on ${t.leave}, you lose a day and a half and land before breakfast on ${t.day(1, true)}. Coming home, the clock runs back: you leave Delhi at 06:20 and land in Miami at 20:35 the same day.</p>`;

  g.operator = (t) => `
    <div class="grid2">
      <div class="panel">
        <h4>Nepal Hiking Team</h4>
        <p>Kathmandu-based company (Nayabazar 16), booked direct, not through a reseller.</p>
        <p><strong>Ganga Raj Thapa</strong>, co-founder and managing director<br>
        <a href="mailto:sales@nepalhikingteam.com">sales@nepalhikingteam.com</a> · +977-01-4389212<br>
        <a href="https://www.nepalhikingteam.com" target="_blank" rel="noopener">nepalhikingteam.com</a></p>
        <p><strong>24-hour emergency:</strong> Ganga <a href="tel:+9779851058678">+977 98510 58678</a> · Balaram <a href="tel:+9779851058667">+977 98510 58667</a></p>
        <p class="muted">Save both numbers in every phone, and write them on the insurance card.</p>
      </div>
      <div class="panel">
        <h4>The price</h4>
        <table class="tbl compact">
          <tr><td>17-day private EBC trek, final itinerary</td><td class="r">$1,585 × 3</td></tr>
          <tr class="sum"><td>Total for three</td><td class="r">$4,755</td></tr>
        </table>
        <p class="muted">The final price includes the extra night at Tengboche on the way down.</p>
      </div>
    </div>
    <h3>What Larbi asked for, and what we got</h3>
    <ul class="ticks">
      <li><strong>A slower walk out.</strong> Done: a second night at Tengboche (Day 12), then Namche (Day 13) and a long last day to Lukla (Day 14).</li>
      <li><strong>A buffer day in Kathmandu.</strong> Day 16 is held for Lukla flight delays. NHT transfers us to the airport on Day 17, ${t.day(17)}, about three hours before the Delhi flight.</li>
      <li><strong>Lukla flights.</strong> In peak season (March to May) they may fly from Ramechhap instead of Kathmandu, a 3–4 hour drive each way; NHT arranges the transfers at no extra cost. If the return flight is cancelled, shared helicopter seats cost about $350–400 per person extra.</li>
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
    <p class="lead">Two bags: a <strong>duffel</strong> the porters carry (NHT lends it) and a <strong>daypack</strong> you carry. Your suitcase stays at the Kathmandu hotel. Lukla flights usually allow about <strong>15 kg per person including hand luggage</strong>. Confirm with NHT. A porter carries up to 25 kg for two trekkers, so keep each duffel to about <strong>12 kg</strong>.</p>
    <div class="callout"><h4>Nepal Hiking Team's packing list</h4><p>NHT's own <a href="https://www.nepalhikingteam.com/equipment-checklist" target="_blank" rel="noopener">equipment checklist</a> goes category by category. They provide a <strong>70-litre duffel</strong>, a <strong>down jacket</strong> and a <strong>four-season sleeping bag</strong> rated to −20 °C (both returned after the trek), a trekking map, and a basic first-aid kit with the guide. No sleeping-bag liner, so bring your own. Nepal's plugs are types C, D and M: pack an adapter.</p></div>
    <div class="grid3">
      <div class="panel"><h4>Layering, the core idea</h4><p><strong>Base</strong> (merino against skin) → <strong>mid</strong> (fleece) → <strong>insulation</strong> (down, loaned) → <strong>shell</strong> (wind and rain). Mornings at Lobuche are −10 °C, and middays at Phakding are 20 °C. You add and remove layers all day.</p></div>
      <div class="panel"><h4>Buy at home</h4><p>Anything that has to fit: <strong>boots</strong> (break them in for 50+ miles), socks, base layers, pants, gloves and sunglasses.</p></div>
      <div class="panel"><h4>Don't bring</h4><p>Cotton (it stays wet and cold), jeans, more than 3–4 days of clothes, a hair dryer, or a down jacket and sleeping bag (NHT lends them).</p></div>
    </div>
    <p class="muted">Tap <span class="pill">L</span> Larbi, <span class="pill">A</span> Adam or <span class="pill">N</span> Norah once you <strong>have</strong> the item; tap again to untick. Add weights (grams) to see each list's total.</p>`;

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
    <p>It must <strong>name trekking up to 6,000 m and helicopter evacuation</strong>. Plain travel insurance stops at about 4,500 m, below most of your trek. NHT coordinates a rescue, and your insurer pays for it. Keep the policy number and the 24-hour phone number on paper in every pack.</p>
    <p>NHT's <a href="https://www.nepalhikingteam.com/travel-insurance" target="_blank" rel="noopener">travel insurance guide</a> asks for cover <strong>up to 6,000 m</strong> (Kala Patthar is 5,545 m) including helicopter evacuation, medical and hospital care, and trip cancellation. For US travellers they suggest <strong>World Nomads (Explore plan, level 3)</strong>, Tugo, Blue Cross, BHTP, Travelex or InsureMyTrip. NHT doesn't sell insurance; read the altitude clause before you buy.</p>`;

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
