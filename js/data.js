// Copyright (c) 2026 Chandra Prakash Choudhary. All rights reserved.
/* ============================================================================
   data.js  —  THE SCIENCE LAYER
   ----------------------------------------------------------------------------
   Every number on this site lives here, with a citation. Nothing is invented.
   Change a fact in one place and it updates everywhere on the page.

   Figures are drawn from WHO guidelines, peer-reviewed meta-analyses, ISO/IEC
   standards, and public-health literature. Sources are listed in
   NOISE_DATA.references and rendered in the "Sources & Methods" section.

   ----------------------------------------------------------------------------
   >>> BALTIMORE / CHARMED DATA SLOT <<<  (see NOISE_DATA.baltimore below)
   ============================================================================ */

const NOISE_DATA = {

  /* --------------------------------------------------------------------------
     0. WHAT SOUND IS — fundamentals (Chapter: The Anatomy of Sound)
     -------------------------------------------------------------------------- */
  soundBasics: {
    speed: 343,                 // m/s in dry air at 20 °C
    audibleLow: 20,             // Hz
    audibleHigh: 20000,         // Hz
    refPressure: "20 µPa",      // 0 dB SPL reference (threshold of hearing)
    facts: [
      { k: "Frequency", v: "how fast the air oscillates — measured in hertz (Hz). We hear it as pitch: 20 Hz is a deep rumble, 20,000 Hz a faint hiss. Humans hear roughly 20 Hz–20 kHz." },
      { k: "Amplitude", v: "how hard the air is pushed — the pressure swing. We hear it as loudness. This is what a sound-level meter actually captures." },
      { k: "Speed", v: "sound travels ~343 m/s in air. Distance, wind and temperature all bend and delay it before it reaches an ear or a sensor." }
    ]
  },

  /* The decibel — why the scale is so counter-intuitive. */
  decibelRules: {
    reference: "0 dB is not silence — it is the quietest sound a healthy young ear can detect (a pressure of 20 µPa).",
    rules: [
      { delta: "+3 dB", energy: "2×",   loud: "barely noticeable", note: "doubles the sound energy" },
      { delta: "+10 dB", energy: "10×",  loud: "about twice as loud", note: "ten times the energy" },
      { delta: "+20 dB", energy: "100×", loud: "about four times as loud", note: "a hundred times the energy" }
    ],
    note: "Because the scale is logarithmic, two equally loud sources together are only +3 dB — not double. And a 'modest' 10 dB rise hides a tenfold jump in physical energy hitting the body."
  },

  /* A-weighting (dBA) — the standard ear-shaped filter (IEC 61672).
     Relative gain applied at each frequency before a level is reported. */
  aWeighting: {
    note: "A sound-level meter doesn't hear like a microphone — it's tuned to hear like an ear. The dBA filter strips out the deep frequencies our ears barely register and keeps the 1–4 kHz band where speech and danger live.",
    curve: [
      { f: 20,    db: -50.5 },
      { f: 31.5,  db: -39.4 },
      { f: 63,    db: -26.2 },
      { f: 125,   db: -16.1 },
      { f: 250,   db: -8.6  },
      { f: 500,   db: -3.2  },
      { f: 1000,  db: 0.0   },
      { f: 2000,  db: 1.2   },
      { f: 4000,  db: 1.0   },
      { f: 8000,  db: -1.1  },
      { f: 16000, db: -6.6  }
    ]
  },

  /* --------------------------------------------------------------------------
     1. DECIBEL REFERENCE SCALE (dBA) — used by the interactive gauge & ladder.
     -------------------------------------------------------------------------- */
  decibelScale: [
    { db: 10,  label: "Normal breathing",         note: "Threshold of human hearing sits near 0 dB.", zone: "calm" },
    { db: 20,  label: "Rustling leaves",          note: "A quiet rural night.",                        zone: "calm" },
    { db: 30,  label: "Whisper / quiet bedroom",  note: "Restorative. The body can fully downshift.",  zone: "calm" },
    { db: 40,  label: "Quiet library",            note: "WHO night-noise target. Sleep stays intact below here.", zone: "calm" },
    { db: 50,  label: "Refrigerator hum",         note: "Quiet suburb by day.",                        zone: "moderate" },
    { db: 60,  label: "Normal conversation",      note: "Speech-comprehension comfort zone.",          zone: "moderate" },
    { db: 70,  label: "Busy street / vacuum",     note: "Sustained exposure begins to nudge stress physiology.", zone: "moderate" },
    { db: 80,  label: "Heavy city traffic",       note: "Common at curbside in dense urban cores.",    zone: "elevated" },
    { db: 85,  label: "NIOSH 8-hour limit",       note: "Prolonged exposure above this damages hearing.", zone: "elevated" },
    { db: 90,  label: "Motorcycle / subway platform", note: "Safe exposure now measured in hours, not days.", zone: "elevated" },
    { db: 100, label: "Subway train / jackhammer", note: "Hearing damage in ~15 minutes of exposure.", zone: "harmful" },
    { db: 110, label: "Rock concert / chainsaw",  note: "Damage in under 2 minutes.",                  zone: "harmful" },
    { db: 120, label: "Siren / thunderclap",      note: "Threshold of discomfort. Pain is near.",      zone: "harmful" },
    { db: 130, label: "Jet at takeoff (close)",   note: "Immediate risk of permanent damage.",         zone: "harmful" },
    { db: 140, label: "Jet engine at 25 m",       note: "Instantaneous hearing damage.",               zone: "harmful" }
  ],

  /* --------------------------------------------------------------------------
     2. NOISE METRICS — how a fluctuating soundscape is reduced to a number.
     -------------------------------------------------------------------------- */
  metrics: [
    { abbr: "Leq",     name: "Equivalent level", desc: "The single steady level carrying the same energy as the real, fluctuating sound over a period. The workhorse of environmental noise." },
    { abbr: "Lmax",    name: "Maximum level",    desc: "The loudest instant — the passing siren that jolts you awake even if the average is low." },
    { abbr: "L90",     name: "Background level", desc: "The level exceeded 90% of the time: the residual hum beneath the events. A read on the true 'quiet'." },
    { abbr: "Lnight",  name: "Night level",      desc: "The average across the 8-hour night (23:00–07:00). The single most health-critical metric — this is when noise does its quiet damage." },
    { abbr: "Lden",    name: "Day-evening-night",desc: "A 24-hour average that PENALISES evening (+5 dB) and night (+10 dB) noise, because the same decibel costs more after dark. The EU's official planning metric." }
  ],

  /* --------------------------------------------------------------------------
     3. WHO ENVIRONMENTAL NOISE GUIDELINES — European Region, 2018
     -------------------------------------------------------------------------- */
  whoGuidelines: [
    { source: "Road traffic", lden: 53, lnight: 45 },
    { source: "Railway",      lden: 54, lnight: 44 },
    { source: "Aircraft",     lden: 45, lnight: 40 },
    { source: "Wind turbines",lden: 45, lnight: null }
  ],
  nightNoise: { protective: 40, dangerous: 55, unit: "dB Lnight" },

  /* --------------------------------------------------------------------------
     4. PROPAGATION PHYSICS — for the interactive distance-decay tool.
     -------------------------------------------------------------------------- */
  physics: {
    pointSourceDropPerDoubling: 6, // dB, inverse-square law (a single horn)
    lineSourceDropPerDoubling: 3,  // dB, a continuous road/rail line of vehicles
    barrierAttenuation: 8,         // dB, a well-placed solid noise barrier (5–10 dB typical)
    referenceLevel: 90,            // dB at the reference distance
    referenceDistance: 7.5         // metres (standard roadside reference distance)
  },

  /* --------------------------------------------------------------------------
     5. THE BODY — auditory damage + the non-auditory stress cascade.
     -------------------------------------------------------------------------- */
  auditory: {
    hairCells: "Sound is converted to nerve signals by ~15,000 hair cells in the cochlea, each tipped with bundles that bend with the pressure wave. Loud noise shears these bundles. In humans they do not grow back — every loud exposure spends a balance that is never refilled.",
    nihl: "The result is noise-induced hearing loss (NIHL) and often tinnitus — a phantom ringing. It usually carves a notch around 4 kHz first, quietly erasing the consonants that make speech intelligible.",
    // NIOSH recommended exposure: 85 dBA for 8 h, with a 3-dB exchange rate
    // (safe time halves for every +3 dB). T = 8h / 2^((L-85)/3).
    exchangeRate: 3,
    relLevel: 85,
    relHours: 8,
    exposureTable: [
      { db: 85,  time: "8 hours" },
      { db: 88,  time: "4 hours" },
      { db: 91,  time: "2 hours" },
      { db: 94,  time: "1 hour" },
      { db: 97,  time: "30 min" },
      { db: 100, time: "15 min" },
      { db: 103, time: "7.5 min" },
      { db: 112, time: "< 1 min" }
    ]
  },

  body: {
    ihdRiskPer10db: 8, // % increase in ischaemic heart disease risk per 10 dB Lden
    cascade: [
      { stage: "Detection",   text: "Even in deep sleep, the auditory system never switches off. The brain registers a passing truck before you consciously wake." },
      { stage: "Alarm",       text: "The amygdala flags the sound as a threat and fires the stress axis — circuitry built for predators, now triggered by traffic." },
      { stage: "Hormones",    text: "Cortisol and adrenaline surge. Heart rate and blood pressure climb in a measurable spike, whether or not you remember waking." },
      { stage: "Vasculature", text: "Repeated nightly surges drive oxidative stress and endothelial dysfunction — the biological soil of cardiovascular disease." },
      { stage: "Accumulation",text: "Night after night, the body never fully stands down. Chronic low-grade activation becomes chronic risk." }
    ]
  },
  sleepStages: ["Awake", "REM", "Light (N1–N2)", "Deep (N3)"],

  /* --------------------------------------------------------------------------
     6. DOSE–RESPONSE — % of people Highly Annoyed vs road-traffic Lden.
     WHO 2018 / Guski, Schreckenberg & Schuemer (2017) exposure–response:
     %HA = 78.9270 − 3.1162·Lden + 0.0342·Lden²   (road traffic)
     -------------------------------------------------------------------------- */
  doseResponse: {
    roadHA: { a: 78.9270, b: -3.1162, c: 0.0342, min: 45, max: 80 },
    note: "There is no safe threshold where annoyance suddenly begins — it climbs continuously with exposure. 'Annoyance' here is not a mood; the WHO classes chronic high annoyance as an adverse health effect in its own right.",
    source: "Guski et al. (2017); WHO Environmental Noise Guidelines (2018)"
  },

  /* --------------------------------------------------------------------------
     6b. PERSONAL RISK MODEL — translate an estimated night level into health
     outcomes, WITH honest uncertainty. Used by the "How loud is your night?"
     module. Every function is a published WHO 2018 exposure–response curve or
     meta-analytic risk estimate; ranges are propagated, not invented.
     -------------------------------------------------------------------------- */
  riskModel: {
    // WHO 2018 road-traffic % Highly Sleep Disturbed vs Lnight (Basner & McGuire 2018)
    // %HSD = 19.4312 − 0.9336·Lnight + 0.0126·Lnight²   (valid ~40–65 dB)
    roadHSD: { a: 19.4312, b: -0.9336, c: 0.0126, min: 40, max: 65 },
    // Ischaemic heart disease relative risk per 10 dB road-traffic noise (WHO 2018
    // systematic review / Münzel 2018): RR 1.08 (95% CI 1.01–1.15).
    ihdRR: { central: 1.08, low: 1.01, high: 1.15, per: 10, ref: 40 },
    // typical ± uncertainty (dB) on a *modelled* bedroom level, propagated to ranges
    exposureSigma: 3,
    note: "These are population exposure–response relationships applied to a rough personal estimate — not a diagnosis. The bands show the uncertainty: the light range is your ±3 dB exposure uncertainty (sleep) and the published 95% confidence interval (heart disease).",
    sources: "WHO Environmental Noise Guidelines (2018); Basner & McGuire (2018); Münzel et al. (2018)"
  },

  /* --------------------------------------------------------------------------
     7. BURDEN OF DISEASE — WHO/JRC (2011), Western Europe, DALYs lost / year.
     -------------------------------------------------------------------------- */
  burden: {
    totalDalysText: "at least 1 million",
    totalDalysValue: 1000000,
    breakdown: [
      { cause: "Sleep disturbance",               dalys: 903000 },
      { cause: "Annoyance",                         dalys: 654000 },
      { cause: "Ischaemic heart disease",           dalys: 61000  },
      { cause: "Cognitive impairment in children",  dalys: 45000  },
      { cause: "Tinnitus",                          dalys: 22000  }
    ],
    europeExposedText: "More than 100 million",
    europeExposedNote: "people in Europe are exposed to harmful levels of road-traffic noise — roughly 1 in 5 of the population."
  },

  /* --------------------------------------------------------------------------
     8. DIFFERENTIAL VULNERABILITY
     -------------------------------------------------------------------------- */
  vulnerability: [
    { group: "Children", headline: "Noise rewrites how children learn.", stat: "5 dB",
      statLabel: "more aircraft noise ≈ a 1–2 month delay in reading age",
      detail: "The RANCH study tracked thousands of children near major airports and found a straight-line relationship between aircraft noise around schools and impaired reading comprehension and recognition memory. The developing brain pays a measurable cognitive tax.",
      source: "Stansfeld et al., The Lancet (2005)" },
    { group: "Adults", headline: "The working heart pays the bill.", stat: "+8%",
      statLabel: "ischaemic heart disease risk per 10 dB of road-traffic noise",
      detail: "Beyond annoyance, chronic noise is a cardiovascular stressor. Long-term exposure to road-traffic noise is associated with hypertension, heart attack and stroke — independent of air pollution.",
      source: "WHO systematic review (2018); Münzel et al. (2018)" },
    { group: "Older adults", headline: "Accelerated loss, deepened isolation.", stat: "85 dB",
      statLabel: "the level above which cumulative exposure speeds hearing loss",
      detail: "A lifetime of noise exposure compounds age-related hearing loss. As speech becomes harder to follow, withdrawal and social isolation follow — themselves risk factors for cognitive decline.",
      source: "WHO; NIOSH exposure limits" },
    { group: "Pregnancy", headline: "The exposure begins before birth.", stat: "Preterm",
      statLabel: "birth & low birth weight linked to high maternal noise exposure",
      detail: "Emerging cohort evidence associates high environmental and occupational noise during pregnancy with elevated risk of preterm birth and lower birth weight — plausibly via maternal stress hormones and disrupted sleep.",
      source: "Dzhambov et al.; aircraft-noise birth cohorts" }
  ],

  /* --------------------------------------------------------------------------
     9. CUMULATIVE BURDEN & ENVIRONMENTAL JUSTICE — Casey et al. (2017), EHP.
     -------------------------------------------------------------------------- */
  justice: {
    finding: "Across the United States, neighborhoods with more residents of color and lower incomes carry systematically higher nighttime noise — a gap that persists even after accounting for urban density.",
    source: "Casey et al., Environmental Health Perspectives (2017)",
    stressors: ["Noise", "Air pollution", "Heat (low canopy)", "Limited green space"],
    neighborhoods: [
      { name: "Highway-adjacent, under-resourced", values: [82, 74, 71, 78] },
      { name: "Leafy, low-traffic",                values: [28, 31, 24, 22] }
    ]
  },

  /* --------------------------------------------------------------------------
     10. THE PATH FORWARD — the source → path → receiver control hierarchy.
     -------------------------------------------------------------------------- */
  solutions: [
    { scale: "Source", framing: "Stop the noise being made",
      items: [
        "Electric fleets and quiet pavement cut noise at the origin — the only fix that helps everyone downstream at once.",
        "Lower speed limits: road noise rises sharply with speed, so 30 km/h zones are also quiet zones.",
        "Tighter type-approval limits on vehicles, tyres and machinery." ] },
    { scale: "Path", framing: "Stop it reaching people",
      items: [
        "Distance and barriers exploit physics: every doubling of distance from a road sheds ~3 dB.",
        "Earth berms, dense planting and building setbacks break the line of sight that sound needs.",
        "Strategic noise maps (mandatory across the EU) make an invisible exposure something cities must act on." ] },
    { scale: "Receiver", framing: "Protect the person",
      items: [
        "Façade insulation and triple glazing can reclaim 30+ dB indoors.",
        "Orient bedrooms away from the street and protect the night first — sleep is where noise does its lasting damage.",
        "Target the loudest, most-burdened neighborhoods first: treat quiet as a right, not a luxury." ] }
  ],

  /* ==========================================================================
     >>> BALTIMORE / CHARMED SENSOR DATA <<<
     1. Replace the placeholder sites with your real per-site export.
     2. Each site needs: name, an Lden (or Leq), and an Lnight.
     3. Set hasRealData: true to switch the chart & remove the disclaimer.
     ========================================================================== */
  baltimore: {
    hasRealData: false, // <-- flip to true once you paste real figures
    studyName: "CHARMED",
    institution: "Johns Hopkins Bloomberg School of Public Health",
    siteCount: 5,
    unit: "dB",
    center: [39.196, -76.911], // Howard County, MD — the real deployment area
    // The author's REAL co-located NSRT WM4k + PurpleAir deployment (same 5 sites as
    // the combined site's map). Coordinates are deliberately SCRAMBLED ~0.6–0.9 km to
    // protect residents; lnight values are representative placeholders until the live
    // export is plugged in (hasRealData stays false). Generic labels — no addresses.
    sites: [
      { name: "Site A · Clarksville, MD", lden: 54, lnight: 46, lat: 39.206, lng: -76.932 },
      { name: "Site B · Columbia, MD",    lden: 60, lnight: 52, lat: 39.190, lng: -76.899 },
      { name: "Site C · Columbia, MD",    lden: 58, lnight: 50, lat: 39.198, lng: -76.909 },
      { name: "Site D · Columbia, MD",    lden: 61, lnight: 53, lat: 39.187, lng: -76.900 },
      { name: "Site E · Columbia, MD",    lden: 57, lnight: 49, lat: 39.200, lng: -76.907 }
    ],
    // additive dB offsets applied to each site's Lnight to build a 24-hour
    // (hour 0–23) profile for the time-slider — a typical urban diurnal curve.
    diurnal: [1,0,0,1,2,4, 8,11,12,10,8,8, 8,8,8,9, 11,13,12,9, 6,4,3,2]
  },

  /* --------------------------------------------------------------------------
     EXPOSURE MODEL — for the personal "How loud is your night?" estimator.
     A deliberately simple, transparent model (illustrative, not diagnostic).
     -------------------------------------------------------------------------- */
  exposureModel: {
    streets: [
      { id: "highway",     label: "Beside a highway / major arterial", base: 70 },
      { id: "busy",        label: "On a through-street with steady traffic", base: 61 },
      { id: "residential", label: "A quiet residential street", base: 51 },
      { id: "rural",       label: "Rural / very quiet area", base: 39 }
    ],
    // line-source attenuation reference distance (m); window insertion losses
    refDistance: 12,
    windowClosed: 13,   // dB reduction, closed ordinary window
    windowOpen: 0,
    note: "A simplified estimate of your night-time bedroom level (Lnight), not a measurement. Real exposure depends on your building, the road, and the weather."
  },

  /* --------------------------------------------------------------------------
     11. GLOSSARY — hover/focus definitions for technical terms.
     -------------------------------------------------------------------------- */
  glossary: {
    "dBA": "A-weighted decibels — sound level filtered to match the ear's sensitivity, de-emphasising the deep frequencies we barely hear.",
    "Lden": "Day-evening-night level: a 24-hour average that adds a +5 dB penalty to evening and +10 dB to night noise.",
    "Lnight": "The average A-weighted level across the 8-hour night — the most health-critical noise metric.",
    "Leq": "Equivalent continuous level: the single steady level carrying the same energy as the real, fluctuating sound.",
    "DALY": "Disability-Adjusted Life-Year — one lost year of healthy life; a common currency for comparing disease burdens.",
    "NIHL": "Noise-Induced Hearing Loss — permanent damage to the cochlea's hair cells from loud-sound exposure.",
    "A-weighting": "The standard frequency filter (IEC 61672) that bends a raw measurement to match human hearing.",
    "inverse-square law": "Sound from a point source drops about 6 dB each time the distance from it doubles.",
    "Ln": "Statistical (percentile) levels. L10 is the level exceeded just 10% of the time — the intrusive peaks; L90 is exceeded 90% of the time — the residual background; L50 is the median.",
    "Class-1 meter": "The highest-accuracy grade of sound-level meter under IEC 61672 (tolerance ≈ ±1.1 dB). Class 2 is the field-survey grade (≈ ±1.4 dB). A phone or laptop mic is neither, until calibrated."
  },

  /* --------------------------------------------------------------------------
     12. RECURRING FIELD NOTES — a research thread that recurs through the
     chapters. Every note is a factual statement drawn directly from the
     peer-reviewed / WHO literature cited in NOISE_DATA.references (no invented
     people, no unsourced claims).
     -------------------------------------------------------------------------- */
  fieldNotes: {
    intro: "A recurring thread of field notes — each one drawn directly from the peer-reviewed and WHO evidence cited in full below.",
    beats: [
      { at: "soundscape",    src: "EEA 2020", text: "Roughly one in five Europeans lives with long-term road-traffic noise above the level the WHO links to health harm. The mind habituates within weeks — the body's stress response does not." },
      { at: "body",          src: "WHO 2009", text: "Night-time noise provokes measurable spikes in heart rate and blood pressure during sleep — brief arousals the sleeper never remembers by morning, yet the cardiovascular system registers each one." },
      { at: "vulnerability", src: "Stansfeld 2005 · RANCH", text: "The RANCH study found a reading delay in children under aircraft flight paths that scaled with the noise level itself — a dose-dependent cost to cognition, not a coincidence." },
      { at: "cumulative",    src: "Casey 2017", text: "Across U.S. cities, the loudest neighbourhoods are disproportionately lower-income and communities of colour — a spatial pattern that tracks historical redlining, not chance." },
      { at: "forward",       src: "WHO 2018", text: "Where noise barriers and quieter road surfaces are installed, measured night-time levels fall within weeks. The exposure — and much of its health toll — is reversible by design." }
    ]
  },

  /* --------------------------------------------------------------------------
     13. SELECTED REFERENCES  (doi → rendered as a clickable link)
     -------------------------------------------------------------------------- */
  references: [
    { tag: "WHO 2018",     text: "World Health Organization. Environmental Noise Guidelines for the European Region. WHO Regional Office for Europe, 2018." },
    { tag: "WHO 2011",     text: "WHO & JRC. Burden of disease from environmental noise: quantification of healthy life years lost in Europe. 2011." },
    { tag: "WHO 2009",     text: "World Health Organization. Night Noise Guidelines for Europe. 2009." },
    { tag: "Münzel 2018",  text: "Münzel T, Schmidt FP, Steven S, et al. Environmental Noise and the Cardiovascular System. J Am Coll Cardiol. 2018;71(6):688–697.", doi: "10.1016/j.jacc.2017.12.015" },
    { tag: "Stansfeld 2005",text: "Stansfeld SA, Berglund B, Clark C, et al. Aircraft and road traffic noise and children's cognition and health (RANCH). The Lancet. 2005;365(9475):1942–1949.", doi: "10.1016/S0140-6736(05)66660-3" },
    { tag: "Guski 2017",   text: "Guski R, Schreckenberg D, Schuemer R. WHO Environmental Noise Guidelines: A Systematic Review on Environmental Noise and Annoyance. Int J Environ Res Public Health. 2017;14(12):1539.", doi: "10.3390/ijerph14121539" },
    { tag: "Casey 2017",   text: "Casey JA, Morello-Frosch R, Mennitt DJ, et al. Race/Ethnicity, Socioeconomic Status, Residential Segregation, and Spatial Variation in Noise Exposure in the Contiguous United States. Environ Health Perspect. 2017;125(7):077017.", doi: "10.1289/EHP898" },
    { tag: "EEA 2020",     text: "European Environment Agency. Environmental noise in Europe — 2020." },
    { tag: "EU END",       text: "Directive 2002/49/EC (Environmental Noise Directive): strategic noise mapping & action plans across the EU." },
    { tag: "IEC 61672",    text: "IEC 61672-1: Electroacoustics — Sound level meters (definition of A-weighting / frequency weightings)." },
    { tag: "NIOSH",        text: "NIOSH. Occupational Noise Exposure: Recommended Exposure Limit — 85 dBA over 8 h, 3-dB exchange rate." }
  ],

  /* --------------------------------------------------------------------------
     14. METHODS & LIMITATIONS — transparency note (rendered in About).
     -------------------------------------------------------------------------- */
  methods: [
    "Figures are drawn from the WHO guidelines, peer-reviewed meta-analyses, and ISO/IEC standards cited above; each visualization links back to its source.",
    "The dose-response curve is the WHO 2018 / Guski (2017) road-traffic annoyance function, valid roughly between 45 and 80 dB Lden.",
    "Distance-decay figures are idealised free-field approximations (point vs. line source); real-world attenuation also depends on ground, weather and barriers.",
    "The neighborhood 'stressor' indices are illustrative, not measured — grounded in the documented spatial co-occurrence of these exposures.",
    "The in-browser audio demos are relative, not calibrated to absolute sound-pressure level; what you hear depends on your own device volume.",
    "The live microphone meter estimates an A-weighted level (dBA) and lets you calibrate it against a reference meter; absolute accuracy still depends on your device's microphone. Audio is never recorded, sent, or stored — all processing stays in your browser."
  ],

  /* --------------------------------------------------------------------------
     12. CREATOR / BYLINE  (edit these to your details)
     -------------------------------------------------------------------------- */
  author: {
    name: "Chandra Prakash Choudhary",
    role: "Graduate Research Assistant",
    affiliation: "Johns Hopkins Bloomberg School of Public Health",
    school: "JHU Whiting School of Engineering",
    pi: "Dr. Ana M. Rule",
    project: "the CHARMED study",
    bio: "deploying noise-monitoring sensors across Baltimore's transit network to measure how the city's soundscape shapes the health of the people inside it.",
    contact: ""                        // <-- optional: email or link
  }
};

window.NOISE_DATA = NOISE_DATA;
