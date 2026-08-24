/* ============================================================================
   air/js/data.js — THE SCIENCE LAYER (Air Pollution & Human Health)
   ----------------------------------------------------------------------------
   Every figure lives here, with a source. Nothing is invented. Drawn from WHO
   guidelines, US EPA, the Global Burden of Disease / State of Global Air, and
   peer-reviewed literature. Sources render in "Sources & Methods".
   ============================================================================ */

const AIR_DATA = {

  /* --------------------------------------------------------------------------
     HEADLINE FIGURES
     -------------------------------------------------------------------------- */
  headline: {
    deathsAmbient: "4.2 million",      // WHO — premature deaths/yr from ambient air pollution
    deathsTotal: "6.7 million",        // ambient + household
    breatheBadAir: 99,                 // % of world breathing air above WHO guidelines (WHO 2022)
    pm25Guideline: 5,                  // WHO 2021 annual PM2.5 guideline (µg/m³)
    lifeLost: "2.2 years"              // avg global life-expectancy loss from PM2.5 (AQLI)
  },

  /* AQI is computed from up to six "criteria" pollutants — it reports whichever
     sub-index is worst at any moment. */
  aqiComponents: [
    { sym: "PM2.5", name: "fine particles" },
    { sym: "PM10",  name: "coarse particles" },
    { sym: "O₃",    name: "ozone" },
    { sym: "NO₂",   name: "nitrogen dioxide" },
    { sym: "SO₂",   name: "sulphur dioxide" },
    { sym: "CO",    name: "carbon monoxide" }
  ],

  /* --------------------------------------------------------------------------
     US EPA AIR QUALITY INDEX — categories, colours, health messages
     -------------------------------------------------------------------------- */
  aqi: [
    { max: 50,  name: "Good",                           color: "#56C667", text: "Air quality is satisfactory; little or no risk." },
    { max: 100, name: "Moderate",                       color: "#E6C12E", text: "Acceptable — but unusually sensitive people should watch for symptoms." },
    { max: 150, name: "Unhealthy for Sensitive Groups", color: "#F2913D", text: "Children, the elderly, and people with heart or lung disease feel it first." },
    { max: 200, name: "Unhealthy",                      color: "#F0455B", text: "Everyone may begin to feel effects; sensitive groups, more seriously." },
    { max: 300, name: "Very Unhealthy",                 color: "#A56CC1", text: "Health alert — the risk of effects is increased for everyone." },
    { max: 500, name: "Hazardous",                      color: "#8B4A52", text: "Emergency conditions; the entire population is affected." }
  ],

  /* --------------------------------------------------------------------------
     PARTICLE-SIZE COMPARISON (µm) — why 2.5 microns is the dangerous one
     -------------------------------------------------------------------------- */
  particleSizes: [
    { label: "Human hair",        um: 60,  note: "50–70 µm across — the reference for the naked eye." },
    { label: "Fine beach sand",   um: 90,  note: "Roughly what we picture when we think 'dust'." },
    { label: "PM10",              um: 10,  note: "Inhalable — caught in the nose, throat, upper airways." },
    { label: "PM2.5",             um: 2.5, note: "≈ 1/25th the width of a hair. Slips past every defense into the deep lung." },
    { label: "Alveolar wall",     um: 0.5, note: "The air–blood barrier PM2.5 crosses to enter the bloodstream." }
  ],

  /* --------------------------------------------------------------------------
     THE POLLUTANTS
     -------------------------------------------------------------------------- */
  pollutants: [
    { sym: "PM2.5", name: "Fine particulate matter", origin: "Combustion — traffic, wildfire, power plants, wood smoke.",
      effect: "Penetrates deep into the alveoli and crosses into the blood. The single deadliest air pollutant; tied to heart disease, stroke, lung cancer.", who: "5 µg/m³ annual" },
    { sym: "PM10", name: "Coarse particulate matter", origin: "Dust, construction, roads, pollen, mould.",
      effect: "Irritates and inflames the upper airways; aggravates asthma and bronchitis.", who: "15 µg/m³ annual" },
    { sym: "NO₂", name: "Nitrogen dioxide", origin: "High-temperature combustion — overwhelmingly traffic.",
      effect: "Inflames airways, lowers lung function, and is the clearest chemical fingerprint of a busy road.", who: "10 µg/m³ annual" },
    { sym: "O₃", name: "Ground-level ozone", origin: "Not emitted — forged when NOₓ + VOCs cook in sunlight.",
      effect: "A powerful oxidant that scars lung tissue. Peaks on hot, sunny afternoons.", who: "60 µg/m³ peak season" },
    { sym: "CO", name: "Carbon monoxide", origin: "Incomplete combustion — engines, faulty heaters.",
      effect: "Binds haemoglobin ~240× harder than oxygen, silently starving the body of it.", who: "—" },
    { sym: "SO₂", name: "Sulphur dioxide", origin: "Coal and oil burning, smelting — the industrial fingerprint.",
      effect: "Constricts airways and seeds the particles behind acid rain.", who: "40 µg/m³ 24-hour" },
    { sym: "VOCs", name: "Volatile organic compounds", origin: "Fuels, solvents, paints, off-gassing — an invisible chemical soup.",
      effect: "Feed ozone formation; several (e.g. benzene) are known carcinogens.", who: "varies" },
    { sym: "Pb", name: "Lead & air toxics", origin: "Leaded fuel legacy, aviation gas, smelters.",
      effect: "A potent neurotoxin with no safe level — it lingers in soil and bone for decades.", who: "0.15 µg/m³" }
  ],

  /* --------------------------------------------------------------------------
     THE MEASUREMENT PROBLEM
     -------------------------------------------------------------------------- */
  measurement: [
    { h: "Place is everything", p: "A monitor 100 m away can read a different world. Air quality is hyper-local — a curbside differs sharply from a backyard on the same block." },
    { h: "The instrument drifts", p: "Humidity swells particles and fools optical sensors; heat shifts the electronics. Without correction, the number lies." },
    { h: "Reference vs. low-cost", p: "Regulatory-grade monitors are accurate but rare and costly. Low-cost sensors are everywhere but need careful calibration against them." },
    { h: "QA/QC is the work", p: "Raw sensor streams are messy — spikes, dropouts, drift. Validation and cleaning is where trustworthy data is actually made." },
    { h: "Data deserts", p: "The most burdened communities often have the fewest monitors — so the harm is real but officially unseen." }
  ],

  /* --------------------------------------------------------------------------
     THE BODY UNDER ASSAULT — the journey + organ damage (centerpiece)
     -------------------------------------------------------------------------- */
  journey: [
    { stage: "The breath", text: "You take ~22,000 breaths a day, moving some 11,000 litres of air. Every one carries whatever the air carries." },
    { stage: "Past the gates", text: "Nose hairs and mucus trap the coarse particles. PM2.5 is too small — it sails straight through into the deep lung." },
    { stage: "The alveoli", text: "In the air sacs, the barrier to the blood is thinner than a single cell. Fine particles cross it — and enter circulation." },
    { stage: "Into the blood", text: "Now systemic, particles ride the bloodstream to every organ, triggering inflammation and oxidative stress as they go." }
  ],
  organs: [
    { organ: "Lungs", harm: "Inflammation, reduced function, asthma and COPD — and, over years, lung cancer even in people who never smoked." },
    { organ: "Heart & vessels", harm: "Arterial inflammation accelerates atherosclerosis, raising the risk of heart attack and stroke. Air pollution is a cardiovascular disease." },
    { organ: "Brain", harm: "Ultrafine particles cross the blood–brain barrier; exposure is linked to cognitive decline, dementia and impaired development." },
    { organ: "Pregnancy", harm: "Particles reach the placenta. Exposure is tied to low birth weight, preterm birth, and lifelong consequences for the child." }
  ],
  process: { oxidative: "Oxidative stress", inflammation: "Inflammation", note: "Two words that hide the mechanism: particles generate reactive oxygen species that damage cells, and the body's inflammatory response — meant to heal — becomes a slow, system-wide fire." },

  /* SCROLL-DRIVEN BODY: organ-by-organ damage as exposure & AQI rise.
     `p` = scroll progress (0–1); `organ` keys the figure that inflames. */
  bodyStages: [
    { p: 0.04, organ: "none",  title: "Clean air, quiet body", text: "At an AQI in the green, every organ works as designed. Hold this picture — it's the baseline we're about to lose." },
    { p: 0.20, organ: "lungs", title: "The lungs ignite", text: "PM2.5 lodges deep in the alveoli. Airways inflame, narrow and stiffen — the lungs feel every bad-air day first, through asthma, COPD, and lost capacity." },
    { p: 0.40, organ: "heart", title: "The heart strains", text: "Particles cross into the blood. Vessels inflame, plaque accelerates, blood thickens and clots more easily — air pollution becomes cardiovascular disease, heart attack, stroke." },
    { p: 0.58, organ: "brain", title: "The brain under siege", text: "Ultrafine particles breach the blood–brain barrier, seeding the neuroinflammation now linked to cognitive decline, dementia, and disrupted development in children." },
    { p: 0.74, organ: "womb",  title: "Before the first breath", text: "Particles reach the placenta. Maternal exposure is tied to low birth weight and preterm birth — the damage can begin before a child has drawn a single breath." },
    { p: 0.90, organ: "all",   title: "A body on fire", text: "Year upon year, the exposure leaves nothing untouched: a slow, system-wide inflammation that, across a population, steals an average of 2.2 years of life." }
  ],

  /* --------------------------------------------------------------------------
     VULNERABLE POPULATIONS
     -------------------------------------------------------------------------- */
  vulnerable: [
    { group: "Children", stat: "↑ breaths/min", detail: "Smaller bodies breathe faster, taking in more air — and pollution — per kilogram. Their lungs and brains are still being built; schools beside highways pay a measurable price in development and attention." },
    { group: "Pregnancy", stat: "Before birth", detail: "Specific windows of fetal development are acutely vulnerable. Maternal exposure is linked to low birth weight and preterm birth — the exposure begins before the first breath." },
    { group: "Older adults", stat: "A lifetime's dose", detail: "Decades of accumulated exposure meet shrinking physiological reserve and existing heart and lung conditions — so the same air does far more harm." },
    { group: "Pre-existing illness", stat: "Amplified", detail: "Asthma, COPD, and heart disease turn an ordinary bad-air day into an emergency-room day. Pollution doesn't create equal risk; it multiplies existing risk." }
  ],

  /* --------------------------------------------------------------------------
     HISTORICAL ARC
     -------------------------------------------------------------------------- */
  history: [
    { year: "1948", title: "Donora, Pennsylvania", text: "A temperature inversion traps smelter smog over a steel town for five days. 20 dead, thousands sickened — the U.S. wake-up call." },
    { year: "1952", title: "The Great Smog of London", text: "Coal smoke blankets the city for four days; an estimated 4,000–12,000 die. It forces the world's first modern Clean Air Act (1956)." },
    { year: "1970", title: "The U.S. Clean Air Act", text: "Landmark federal law sets national air-quality standards and creates the regulatory machinery that still governs the air today." },
    { year: "1975–96", title: "Unleading gasoline", text: "Lead is phased out of U.S. fuel; population blood-lead levels fall by ~90% — one of public health's greatest victories." },
    { year: "1990", title: "Defeating acid rain", text: "Clean Air Act amendments cap SO₂ with a pioneering cap-and-trade market. Emissions fall faster and cheaper than anyone predicted." },
    { year: "1997", title: "PM2.5 takes focus", text: "As visible smog clears, science reveals the invisible killer: fine particles. New standards target what the eye can't see." },
    { year: "Now", title: "Wildfire smoke & injustice", text: "Climate-driven wildfires erase decades of progress in days, while hyper-local disparities expose who was never really protected." }
  ],

  /* --------------------------------------------------------------------------
     ENVIRONMENTAL JUSTICE
     -------------------------------------------------------------------------- */
  justice: {
    finding: "Neighborhoods that government maps marked 'hazardous' for lending in the 1930s — overwhelmingly communities of color — still breathe measurably more NO₂ and PM2.5 today. The redline became a breathing line.",
    source: "Lane et al., Environ. Sci. Technol. Lett. (2022)",
    stressors: ["NO₂ (traffic)", "PM2.5", "Industry / ports", "Monitoring gaps"],
    neighborhoods: [
      { name: "Historically redlined, highway-bound", values: [80, 76, 72, 84] },
      { name: "Historically favored, low-traffic",    values: [30, 33, 22, 18] }
    ]
  },

  /* --------------------------------------------------------------------------
     THE PATH FORWARD
     -------------------------------------------------------------------------- */
  solutions: [
    { scale: "Policy", items: ["Tighten standards toward the WHO 2021 guidelines — the science moved; the limits should too.", "Electrify transport and retire coal — attack PM2.5 and NO₂ at the source.", "Enforce where it matters most: target the most-burdened neighborhoods first."] },
    { scale: "Urban design", items: ["Distance homes, schools and clinics from highways and ports.", "Green buffers and the right trees filter and deflect roadside pollution.", "Low-emission zones turn whole districts breathable."] },
    { scale: "Personal", items: ["Check a real-time AQI before outdoor activity; reschedule hard exercise on bad-air days.", "A well-fitted mask and a HEPA purifier meaningfully cut indoor PM2.5.", "Seal combustion indoors — gas stoves and wood smoke are pollution you control."] },
    { scale: "Democratize data", items: ["Low-cost sensor networks put measurement in residents' hands.", "Open, validated data turns invisible harm into undeniable evidence.", "Fill the data deserts — you cannot fix what you refuse to measure."] }
  ],

  /* --------------------------------------------------------------------------
     ORGAN DETAIL — for hover/tap on the body figure (feature 1)
     -------------------------------------------------------------------------- */
  organDetails: {
    lungs:  { title: "Lungs", path: "PM2.5 deposits deep in the alveoli, driving inflammation and oxidative stress. Chronic exposure lowers lung function and raises asthma, COPD and lung-cancer risk — even in people who never smoked.", src: "IARC: outdoor air pollution classified a Group 1 carcinogen (2013)" },
    heart:  { title: "Heart & vessels", path: "Particles entering the blood inflame vessel walls, accelerate atherosclerosis, raise blood pressure and make clots more likely — triggering heart attacks and strokes.", src: "Brook et al., AHA Scientific Statement, Circulation (2010)" },
    brain:  { title: "Brain", path: "Ultrafine particles reach the brain through the blood and the olfactory nerve, seeding the neuroinflammation linked to cognitive decline and dementia, and to disrupted development in children.", src: "Livingston et al., Lancet Commission on dementia (2020)" },
    womb:   { title: "Reproductive", path: "Particles and their inflammatory effects reach the placenta. Maternal exposure is associated with low birth weight and preterm birth — harm that can begin before the first breath.", src: "WHO; aircraft/road birth-cohort studies" },
    liver:  { title: "Liver & metabolism", path: "System-wide inflammation from air pollution is linked to insulin resistance and metabolic disease, adding to the body's chronic load.", src: "Rajagopalan & Brook, Diabetes (2012)" },
    kidneys:{ title: "Kidneys", path: "Continually filtering inflamed, particle-laden blood is associated with declining kidney function and chronic kidney disease.", src: "Bowe et al., J Am Soc Nephrol (2018)" }
  },

  /* --------------------------------------------------------------------------
     POLLUTANT DEEP-DIVE — keyed by symbol (feature 7). Illustrative patterns.
     -------------------------------------------------------------------------- */
  pollutantExtra: {
    "PM2.5": { forms: "Released directly by combustion and formed in the air from gases. Spikes on still winter nights and during wildfires.", curve: [.3,.32,.3,.42,.62,.7,.55,.5,.55,.72,.88,.6], cap: "typical day · rush-hour & still-night peaks" },
    "PM10":  { forms: "Mechanical dust — roads, construction, agriculture, wind-blown soil and pollen.", curve: [.4,.32,.34,.5,.62,.56,.62,.7,.66,.52,.46,.42], cap: "typical day · dust & wind driven" },
    "NO₂":   { forms: "Born in hot engine exhaust; its level is a near-direct readout of traffic.", curve: [.2,.15,.2,.5,.86,.6,.4,.45,.55,.82,.6,.3], cap: "typical day · twin traffic peaks (AM & PM)" },
    "O₃":    { forms: "Not emitted — cooked from NOₓ + VOCs under sunlight. Peaks on hot afternoons.", curve: [.1,.08,.1,.16,.32,.56,.8,.96,.85,.6,.32,.16], cap: "typical day · builds in afternoon sun" },
    "CO":    { forms: "Incomplete combustion — vehicles, generators, faulty heaters.", curve: [.3,.26,.3,.55,.8,.6,.45,.45,.5,.76,.6,.36], cap: "typical day · traffic & winter heating" },
    "SO₂":   { forms: "Coal and oil burning and metal smelting — episodic industrial plumes.", curve: [.2,.2,.26,.2,.6,.92,.4,.26,.3,.7,.36,.26], cap: "typical day · episodic industrial plumes" },
    "VOCs":  { forms: "Evaporating fuels, solvents, paints and off-gassing — a daytime chemical haze.", curve: [.3,.3,.36,.46,.6,.66,.6,.55,.6,.56,.46,.4], cap: "typical day · solvents & fuels" },
    "Pb":    { forms: "A legacy of leaded fuel, now mostly from aviation gas and smelters.", curve: [1,.9,.7,.5,.32,.22,.13,.09,.07,.06,.05,.04], cap: "trend since ~1980 · ↓ after leaded-fuel phase-out" }
  },

  /* --------------------------------------------------------------------------
     WILDFIRE WEEK — acute event scenario (feature 8). Representative, illustrative.
     -------------------------------------------------------------------------- */
  wildfire: {
    days: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    aqi:  [42, 78, 168, 286, 412, 240, 88],
    note: "A single wildfire week can erase years of clean-air progress in days — and expose millions at once. Acute spikes layer on top of the chronic exposure the body already carries.",
    cite: "Representative of recent North American wildfire-smoke episodes"
  },

  /* --------------------------------------------------------------------------
     REDLINING → BREATHING LINE (feature 5). Stylized HOLC grades; the
     present-day pollution association is from Lane et al. (2022).
     -------------------------------------------------------------------------- */
  redline: {
    grades: [
      { g: "A", label: "“Best”",         color: "#4F9D69", exposure: 0.25 },
      { g: "B", label: "“Desirable”",    color: "#3F73A6", exposure: 0.42 },
      { g: "C", label: "“Declining”",    color: "#E0B23C", exposure: 0.68 },
      { g: "D", label: "“Hazardous”",    color: "#C24038", exposure: 0.92 }
    ],
    note: "In the 1930s, the federal HOLC graded neighborhoods for mortgage risk — marking those with residents of color “hazardous” in red. Decades later, those same blocks measure the highest NO₂ and PM2.5. The redline became a breathing line.",
    source: "Lane et al., Environ. Sci. Technol. Lett. (2022)"
  },

  /* --------------------------------------------------------------------------
     THE BREATHED CITY — the project's signature idea (SPACE facet).
     Pollutants decay from a road at DIFFERENT rates, so a single monitor —
     sited for convenience, away from the curb — systematically under-reads the
     near-road pollutants most people actually breathe. The gap between the true
     population-weighted exposure and the monitor's reading = Exposure
     Misallocation. Concentrations follow conc(d)=bg+(curb−bg)·e^(−d/L);
     decay lengths are representative of the near-road literature. Illustrative,
     not a specific monitor — see Methods.
     -------------------------------------------------------------------------- */
  gradient: {
    hypothesis: "Exposure assessment built on sparse, conveniently-sited monitors misallocates the near-road pollutants that vary most over metres. Because each pollutant has its own decay length, the “safe distance” is pollutant-specific — and gradient-resolved sensing, not a single station, is what the air actually requires.",
    maxDist: 500,            // metres from the curb shown
    monitorDefault: 280,     // where a regulatory monitor often sits (school/park setback)
    resBand: [20, 160],      // metres: where most road-side residents actually live (pop weighting)
    pollutants: [
      { sym: "UFP",   name: "Ultrafine particles", color: "#FF6A3D", curb: 100, bg: 8,  L: 90,  unit: "×10³/cm³", who: "no standard yet",
        note: "The steepest gradient of all — near-background within ~150 m. Invisible to every regulatory network." },
      { sym: "NO₂",   name: "Nitrogen dioxide",    color: "#A56CC1", curb: 56,  bg: 18, L: 150, unit: "µg/m³",   who: "10 µg/m³ annual",
        note: "The chemical fingerprint of traffic; roughly halves within ~150–200 m of the road." },
      { sym: "PM2.5", name: "Fine particles",      color: "#E8A33D", curb: 16,  bg: 12, L: 600, unit: "µg/m³",   who: "5 µg/m³ annual",
        note: "Largely regional — barely falls across a block. A single monitor reads it well; the others, badly." }
    ],
    steps: [
      { n: "0 m · the curb",            t: "Everything peaks together", d: "At the road's edge, every traffic pollutant is at its maximum — ultrafines, NO₂ and PM2.5 at once." },
      { n: "50 m · the front door",     t: "The steep ones drop first", d: "Within a few car-lengths, ultrafines and NO₂ are already falling fast. PM2.5 has hardly moved." },
      { n: "150 m · the backyard",      t: "The gradients separate",    d: "NO₂ has roughly halved and ultrafines are near background — yet PM2.5 is almost unchanged. The 'safe distance' depends entirely on which pollutant you mean." },
      { n: "280 m · the monitor",       t: "Where we choose to measure", d: "The regulatory monitor sits back here — convenient, leafy, and blind to the curb. It reads a city almost no one lives in." },
      { n: "the gap",                   t: "The breathed city ≠ the measured city", d: "Most people live inside the near-road band the monitor never sees. The difference is the exposure we misallocate — and the inequity we miss." }
    ],
    caption: "Concentrations modelled as conc(d)=bg+(curb−bg)·e^(−d/L); decay lengths are representative of the near-road literature. Illustrative, not a specific site.",
    source: "Karner et al. 2010; Apte et al. 2017; HEI 2010; Zhu et al. 2002 (decay basis; the misallocation metric is the author's proposed framing)"
  },

  /* THE OVERARCHING THESIS — shared across both sites (this is the SPACE facet). */
  thesis: {
    kicker: "The discovery",
    title: "Exposure has a shape. The average is only its shadow.",
    body: "Environmental health is governed by a single long-term mean — annual PM2.5, the number on the map. But the body responds to structure, not the mean. Two people with the same neighborhood average can carry very different burdens, because exposure is structured in space and in time — and the harm hides in the structure the average throws away.",
    facet: "Here, in space: you don't breathe the city's average, you breathe its gradient — and the monitor sits in the gap. On the noise + air site, the same idea in time — synchronized traffic erodes the night's recovery window.",
    direction: "The direction this points: exposure assessment should be gradient- and rhythm-aware, not mean-only — exactly the structure that high-resolution sensor networks and GIS can finally measure.",
    crossLabel: "See it in time → the Noise + Air site",
    crossHref: "../combined/index.html#recovery"
  },

  /* --------------------------------------------------------------------------
     METHODS & LIMITATIONS (feature 10)
     -------------------------------------------------------------------------- */
  methods: [
    "Figures come from the WHO, US EPA, the Global Burden of Disease / State of Global Air, and the peer-reviewed literature cited; each visualization links back to its source.",
    "On the body, AQI is derived from PM2.5 via US EPA breakpoints, and life-expectancy loss uses the AQLI relationship (~0.098 years per µg/m³ of annual PM2.5 above the WHO guideline of 5).",
    "Life-lost values assume sustained, year-round exposure across a lifetime versus WHO-guideline air — an illustrative estimate, not a personal prognosis.",
    "Pollutant daily/trend curves illustrate typical patterns; they are not measurements from a specific monitor.",
    "The redlining comparison is a stylized, representative city grid grounded in the documented HOLC-to-pollution association (Lane et al., 2022) — not one real city's data.",
    "The wildfire week is a representative scenario showing acute spikes, not a specific recorded event.",
    "The Breathed City is a proposed framing by the author, not an established metric. Near-road concentrations are modelled as conc(d)=bg+(curb−bg)·e^(−d/L) with decay lengths representative of the near-road literature (ultrafines and NO₂ fall steeply within ~150–200 m; PM2.5 is largely regional). “Exposure misallocation” compares a single setback monitor's reading to a population-weighted near-road exposure — illustrative of a real, documented gradient, not a specific monitor's data.",
    "The figure is a stylized anatomical representation; organ damage is shown qualitatively, not as a medical diagram.",
    "Everything runs in your browser; no data is collected, sent or stored."
  ],

  /* --------------------------------------------------------------------------
     SOURCES
     -------------------------------------------------------------------------- */
  references: [
    { tag: "WHO 2021", text: "WHO Global Air Quality Guidelines: Particulate matter (PM2.5, PM10), Ozone, NO₂, SO₂ and CO. 2021." },
    { tag: "WHO 2022", text: "WHO. Ambient (outdoor) air pollution fact sheet — ~4.2 million deaths/yr; 99% of people breathe air exceeding guideline limits." },
    { tag: "Brook 2010", text: "Brook RD, et al. Particulate Matter Air Pollution and Cardiovascular Disease. AHA Scientific Statement. Circulation. 2010;121(21):2331–2378.", doi: "10.1161/CIR.0b013e3181dbece1" },
    { tag: "Landrigan 2018", text: "Landrigan PJ, et al. The Lancet Commission on pollution and health. The Lancet. 2018;391(10119):462–512.", doi: "10.1016/S0140-6736(17)32345-0" },
    { tag: "Lane 2022", text: "Lane HM, et al. Historical Redlining Is Associated with Present-Day Air Pollution Disparities in U.S. Cities. Environ. Sci. Technol. Lett. 2022;9(4):345–350.", doi: "10.1021/acs.estlett.1c01012" },
    { tag: "GBD / SoGA", text: "Health Effects Institute. State of Global Air — Global Burden of Disease air-pollution estimates." },
    { tag: "US EPA", text: "U.S. Environmental Protection Agency. Air Quality Index (AQI) and National Ambient Air Quality Standards (NAAQS)." },
    { tag: "AQLI", text: "Energy Policy Institute at the University of Chicago (EPIC). Air Quality Life Index — sustained PM2.5 above the WHO guideline costs ≈0.098 life-years per µg/m³. (Life-lost figures here are illustrative estimates of year-round exposure.)" },
    { tag: "Karner 2010", text: "Karner AA, Eisinger DS, Niemeier DA. Near-roadway air quality: synthesizing the findings from real-world data. Environ. Sci. Technol. 2010;44(14):5334–5344 — most traffic pollutants decay toward background within ~150–200 m of the road.", doi: "10.1021/es100008x" },
    { tag: "Apte 2017", text: "Apte JS, et al. High-resolution air pollution mapping with Google Street View cars. Environ. Sci. Technol. 2017;51(12):6999–7008 — block-to-block variation a single monitor cannot capture.", doi: "10.1021/acs.est.7b00891" },
    { tag: "HEI 2010", text: "Health Effects Institute. Traffic-Related Air Pollution: A Critical Review of the Literature on Emissions, Exposure, and Health Effects. HEI Special Report 17. 2010." },
    { tag: "Zhu 2002", text: "Zhu Y, et al. Concentration and size distribution of ultrafine particles near a major highway. J. Air Waste Manag. Assoc. 2002;52(9):1032–1042 — ultrafines fall to near-background within ~100–300 m.", doi: "10.1080/10473289.2002.10470842" }
  ],

  /* --------------------------------------------------------------------------
     CREATOR
     -------------------------------------------------------------------------- */
  author: {
    name: "Chandra Prakash Choudhary",
    role: "Graduate Research Assistant",
    affiliation: "Johns Hopkins Bloomberg School of Public Health",
    school: "JHU Whiting School of Engineering",
    pi: "Dr. Ana M. Rule",
    bio: "deploying PM2.5 and NO₂ sensors across Baltimore and processing millions of sensor readings each week, with GIS certifications from NASA and ISRO — turning raw air-quality data into something people can finally see.",
    contact: ""
  }
};

window.AIR_DATA = AIR_DATA;
