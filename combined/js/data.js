/* ============================================================================
   combined/js/data.js — THE SCIENCE LAYER (Noise + Air, together)
   ----------------------------------------------------------------------------
   The combined-exposure story. Drawn from the cardiovascular & environmental
   epidemiology literature (Münzel, Sørensen, Tétreault, WHO). Co-exposure to
   traffic noise and air pollution is real, correlated, and converges on shared
   biological pathways. Figures are sourced; the risk model is labelled
   illustrative. Sources render in "Sources & Methods".
   ============================================================================ */

const BOTH_DATA = {

  headline: {
    sharedSource: "Road traffic",
    point: "The single biggest source of urban noise is also a leading source of its air pollution. Wherever there is traffic, there is both — arriving at the same homes, the same lungs, the same hearts."
  },

  /* --------------------------------------------------------------------------
     THE SHARED SOURCE — why they travel together
     -------------------------------------------------------------------------- */
  sources: [
    { name: "Engines & exhaust", gives: "NO₂, PM2.5, CO + engine roar", note: "Combustion emits pollutants and sound from the same machine." },
    { name: "Tyres on road", gives: "PM (brake/tyre/road dust) + rolling noise", note: "Above ~40 km/h, tyre noise dominates — and tyre & brake wear are a rising share of PM." },
    { name: "Congestion & speed", gives: "more of both", note: "Stop-start traffic and higher speeds raise emissions and noise together." }
  ],

  /* --------------------------------------------------------------------------
     THE CONVERGENCE — shared biological pathways into the cardiovascular system
     -------------------------------------------------------------------------- */
  pathways: [
    { step: "Two triggers", text: "Noise fires the brain's stress axis (cortisol, adrenaline, a jump in heart rate and blood pressure). Particles cross into the blood and inflame it. Different doors — same building." },
    { step: "Oxidative stress", text: "Both generate reactive oxygen species. Noise does it via chronic stress signalling; air pollution via the particles themselves. The damage chemistry is the same." },
    { step: "Inflammation", text: "Both drive low-grade, system-wide inflammation — the slow fire underlying cardiovascular and metabolic disease." },
    { step: "Endothelial dysfunction", text: "The lining of the blood vessels stiffens and malfunctions under both stressors, raising blood pressure and seeding atherosclerosis." },
    { step: "The shared target", text: "Two invisible exposures, one organ system. Together they raise the risk of hypertension, heart attack, stroke, heart failure and diabetes." }
  ],
  pathwaySource: "Münzel et al., Nat Rev Cardiol (2021); Daiber & Münzel reviews on noise + air pollution",

  /* --------------------------------------------------------------------------
     INDEPENDENT, YET ADDITIVE — the mutual-confounding problem + risk model
     Coefficients are established central estimates, combined additively on
     EXCESS risk (illustrative — true joint effects are an active research area).
     -------------------------------------------------------------------------- */
  riskModel: {
    noisePer10: 0.08,  // ~+8% ischaemic heart disease per 10 dB road-traffic Lden (WHO 2018)
    noiseBase: 50,     // dB Lden reference
    noiseMin: 45, noiseMax: 80,
    airPer10: 0.10,    // ~+10% cardiovascular mortality per 10 µg/m³ PM2.5 (central estimate)
    airBase: 5,        // µg/m³ WHO 2021 annual guideline
    airMin: 5, airMax: 60,
    note: "Because noise and air pollution are correlated, studies must adjust each for the other. When they do, both keep an independent association with heart disease — so their effects are best understood as additive, not double-counted.",
    source: "Tétreault et al. (2013); WHO 2018 & 2021"
  },

  /* --------------------------------------------------------------------------
     THE NIGHT — where the two compound
     -------------------------------------------------------------------------- */
  night: "At night the two stressors compound. Noise fragments sleep and keeps the cardiovascular system aroused, while pollution continues its inflammatory work — and poor sleep itself worsens how the body handles pollution. The hours meant for repair become hours of accumulating harm.",

  /* --------------------------------------------------------------------------
     DOUBLE BURDEN — environmental justice
     -------------------------------------------------------------------------- */
  justice: {
    finding: "The same neighborhoods carry both. Communities beside highways, ports and industrial corridors — disproportionately low-income and of color — breathe the most polluted air and bear the loudest nights at once. The burdens don't just add; they concentrate.",
    source: "Casey et al. (2017); Lane et al. (2022)",
    stressors: ["Traffic noise", "PM2.5 / NO₂", "Proximity to highway", "Fewer green buffers"],
    neighborhoods: [
      { name: "Highway-adjacent, under-resourced", values: [82, 80, 88, 76] },
      { name: "Set-back, leafy", values: [30, 28, 20, 24] }
    ]
  },

  /* --------------------------------------------------------------------------
     SOLUTIONS THAT FIX BOTH AT ONCE
     -------------------------------------------------------------------------- */
  solutions: [
    { title: "Electrify transport", both: "Quieter + cleaner", text: "Electric vehicles cut engine noise and tailpipe NO₂/PM together — the rare fix that attacks both at the source. (Tyre & brake PM remains, so it's not zero.)" },
    { title: "Slow the traffic", both: "Quieter + cleaner", text: "Lower speeds and smoother flow reduce both noise and emissions; 30 km/h zones are quiet zones and clean zones." },
    { title: "Distance, barriers & green", both: "Blocks both", text: "Setbacks, well-designed barriers and dense planting attenuate noise and intercept pollution along the same edge." },
    { title: "Quiet-and-clean zones", both: "Protects both", text: "Low-emission + low-noise zones, and protecting the night, defend the most health-critical hours and the most-burdened blocks first." }
  ],

  /* --------------------------------------------------------------------------
     MULTI-OUTCOME RISK — combined excess risk per disease. Coefficients are
     central estimates from the cited literature, applied per 10 dB (Lden) and
     per 10 µg/m³ (PM2.5) above reference, combined additively on excess risk.
     Illustrative — see Methods.
     -------------------------------------------------------------------------- */
  outcomes: [
    { key: "ihd",    name: "Ischaemic heart disease", sub: "heart attack & angina", noise: 0.08, air: 0.07 },
    { key: "stroke", name: "Stroke",                  sub: "ischaemic & haemorrhagic", noise: 0.05, air: 0.11 },
    { key: "htn",    name: "Hypertension",            sub: "high blood pressure",    noise: 0.07, air: 0.05 },
    { key: "dm",     name: "Type 2 diabetes",         sub: "metabolic",              noise: 0.08, air: 0.10 }
  ],
  outcomeRef: { noiseBase: 50, airBase: 5, noiseMin: 45, noiseMax: 80, airMin: 5, airMax: 60 },

  /* Real-street presets (typical co-exposure pairs; illustrative) */
  scenarios: [
    { name: "Quiet rural",          noise: 42, pm: 6 },
    { name: "Leafy suburb",         noise: 48, pm: 9 },
    { name: "Busy through-street",  noise: 62, pm: 18 },
    { name: "Dense city centre",    noise: 70, pm: 28 },
    { name: "Beside a highway",     noise: 75, pm: 36 }
  ],

  /* 24-hour co-variation — both rise and fall with traffic (illustrative
     typical urban day). noise = dB(A) Leq; air = NO₂ (µg/m³), traffic-led. */
  diurnal: {
    noise: [46,45,45,47,50,55, 62,68,66,61,59,59, 60,60,60,62, 66,70,69,64, 58,54,50,48],
    air:   [22,18,17,18,25,38, 60,78,70,52,44,42, 40,40,42,48, 60,75,68,50, 38,30,26,24],
    note: "Normalized to each pollutant's own range. Notice the twin peaks: both surge at the morning and evening rush, and ebb together overnight — because both are made by the same traffic."
  },

  /* THE EVIDENCE — real cohort & mechanistic studies of co-exposure */
  evidence: [
    { study: "Swiss National Cohort", who: "Héritier et al., 2019 · 4.4 million adults", finding: "Transportation noise and air pollution were each independently linked to heart-attack death. Adjusting for one another weakened the associations but did not erase them.", tag: "Eur Heart J" },
    { study: "Danish nationwide cohorts", who: "Sørensen, Thacher et al.", finding: "Long-term road-traffic noise raised the risk of heart attack, stroke, diabetes and heart failure — and stayed significant after accounting for air pollution.", tag: "Denmark" },
    { study: "Cardiometabolic biomarkers", who: "Cai et al., 2017 · HUNT & Lifelines", finding: "Both road-traffic noise and air pollution were associated with worse blood-pressure and metabolic markers — overlapping cardiometabolic pathways.", tag: "Eur Heart J" },
    { study: "Shared mechanism", who: "Münzel et al., 2021", finding: "Noise and air pollution converge on one core mechanism — oxidative stress, inflammation and autonomic imbalance — which is why their cardiovascular effects can compound.", tag: "Nat Rev Cardiol" }
  ],

  /* MUTUAL ADJUSTMENT — the disentangling story (illustrative magnitudes) */
  disentangle: {
    note: "Because the two exposures travel together, a study that measures only one will blame it for the other's harm as well. The fix is mutual adjustment — statistically controlling each for the other. When researchers do, both keep a real, independent effect. That's the evidence they each matter on their own.",
    bars: [
      { label: "Noise → heart disease", alone: 100, adjusted: 78, color: "var(--noise)" },
      { label: "Air → heart disease",   alone: 100, adjusted: 82, color: "var(--air)" }
    ],
    caption: "Relative effect retained after adjusting for the other exposure (illustrative; both remain statistically significant).",
    source: "Tétreault et al. (2013); Héritier et al. (2019)"
  },

  /* --------------------------------------------------------------------------
     THE RECOVERY WINDOW — the project's signature idea (TIME facet).
     A proposed integrative framing, grounded in established mechanisms:
     because noise & air share a traffic source they peak together, and noise
     persists into the night when the cardiovascular system should "dip" and
     repair. The hours when BOTH sit below a repair threshold = the Recovery
     Window. Two exposure profiles with the SAME 24-h mean can have very
     different windows — the average hides it.

     The two profiles below are REALISTIC SHAPES; main.js normalizes each to an
     identical 24-h mean (`targetNoise`, `targetPM`) by an additive level-shift,
     so the ONLY thing that differs between them is temporal shape. Illustrative,
     not a specific monitor — see Methods.
     -------------------------------------------------------------------------- */
  recovery: {
    hypothesis: "Cardiovascular risk may track the loss of the daily recovery window — the hours when both noise and air sit low enough for the body to repair — better than the 24-hour average that current guidelines use. It is a testable, time-resolved reframing of exposure.",
    repairWindow: [23, 0, 1, 2, 3, 4, 5, 6],   // night hours the CV system should "dip" & repair
    targetNoise: 52,   // dB(A) Leq — common 24-h mean both profiles are normalized to
    targetPM: 14,      // µg/m³ PM2.5 — common 24-h mean both profiles are normalized to
    noiseThr: 45,      // dB — below this, noise allows restorative sleep (WHO night-noise spirit)
    pmThr: 12,         // µg/m³ — below this, air is in a low-stress range
    profiles: [
      { key: "spread", name: "Daytime · set-back street",
        note: "Exposure concentrated in the day; the night truly quiets. A long recovery window.",
        // realistic hourly shapes (0–23h); normalized to the common mean in main.js
        noise: [41,39,39,40,43,49, 57,61,58,53,52,52, 53,53,54,56, 60,62,59,54, 49,46,43,41],
        pm:    [9,8,8,8,10,14, 20,23,18,14,12,11, 11,11,12,13, 17,22,18,13, 11,10,9,9] },
      { key: "nocturnal", name: "Round-the-clock · highway-adjacent",
        note: "Same daily average — but traffic never stops, so the night stays loud and hazy. The recovery window collapses.",
        noise: [53,52,51,51,53,56, 60,62,59,55,53,52, 52,52,53,55, 59,61,60,57, 55,54,53,53],
        pm:    [17,16,16,16,18,21, 24,25,22,18,16,15, 15,15,16,17, 21,24,22,19, 18,17,17,17] }
    ],
    caption: "Both profiles are normalized to an identical 24-hour mean. The only difference is when the exposure lands — and that alone reshapes the recovery window.",
    source: "Münzel 2021; WHO Night Noise Guidelines 2009; Tétreault 2013 (mechanistic basis; metric is the author's proposed framing)"
  },

  /* THE OVERARCHING THESIS — shared across both sites (this is the TIME facet). */
  thesis: {
    kicker: "The discovery",
    title: "Exposure has a shape. The average is only its shadow.",
    body: "Environmental health is governed by a single long-term mean — annual PM2.5, Lden. But the body responds to structure, not the mean. Two people with identical averages can carry very different burdens, because exposure is structured in time and in space — and the harm hides in the structure the average throws away.",
    facet: "Here, in time: synchronized traffic noise and air pollution erode the night's recovery window. On the air site, the same idea in space — you don't breathe the city's average, you breathe its gradient.",
    direction: "The direction this points: exposure assessment should be rhythm- and gradient-aware, not mean-only — exactly the structure that high-frequency sensor and GIS data can finally measure.",
    crossLabel: "See it in space → the Air site",
    crossHref: "../air/index.html#breathed"
  },

  /* --------------------------------------------------------------------------
     ON THE GROUND — the author's real co-located sensor network (Howard County,
     MD). Each station pairs an NSRT WM4k noise meter with a PurpleAir PA-Flex2,
     so noise and air are measured at the SAME point — the convergence, made
     literal. Coordinates are deliberately approximate (~100 m) to protect
     residents. Live ambient air per site is pulled keyless from Open-Meteo;
     the author's own meter readings drop in via the slots below once exported.
     -------------------------------------------------------------------------- */
  sensorNetwork: {
    title: "On the ground",
    intro: "Not a model. Five stations the author deployed across Howard County, Maryland — each one an NSRT WM4k noise meter beside a PurpleAir PA-Flex2, measuring sound and air at the very same spot. The convergence, made real.",
    sensors: { noise: "NSRT WM4k", air: "PurpleAir PA-Flex2" },
    hasRealData: false,            // flip true when the meter export is pasted below
    updated: "",                   // e.g. "2026-06-14"
    liveAir: true,                 // pull live ambient air per site from Open-Meteo (keyless)
    approxRadius: 700,             // metres: each marker is shown as an uncertainty circle, not a pin
    // PRIVACY: lat/lng are deliberately SCRAMBLED — each point is offset ~0.6–0.9 km in a
    // randomized direction from the true site and the real cluster spacing is broken, so the
    // actual residences cannot be inferred. They stay in the right neighbourhoods for the
    // ambient-air lookup. lden/lnight/pm25 = the author's own readings, null until exported.
    sites: [
      { id: "A", label: "Site A · Clarksville, MD", lat: 39.206, lng: -76.932, setting: "Low-traffic residential", lden: null, lnight: null, pm25: null },
      { id: "B", label: "Site B · Columbia, MD",    lat: 39.190, lng: -76.899, setting: "Suburban residential",     lden: null, lnight: null, pm25: null },
      { id: "C", label: "Site C · Columbia, MD",    lat: 39.198, lng: -76.909, setting: "Suburban residential",     lden: null, lnight: null, pm25: null },
      { id: "D", label: "Site D · Columbia, MD",    lat: 39.187, lng: -76.900, setting: "Suburban residential",     lden: null, lnight: null, pm25: null },
      { id: "E", label: "Site E · Columbia, MD",    lat: 39.200, lng: -76.907, setting: "Suburban residential",     lden: null, lnight: null, pm25: null }
    ],
    note: "Locations are deliberately approximate (shown as ~0.7 km circles, offset to protect residents) — not exact addresses. Live air is a modeled estimate (Open-Meteo / CAMS, key-free, fetched in your browser), not a ground monitor. The author's NSRT noise and PurpleAir readings appear here only once exported — nothing is fabricated in the meantime."
  },

  /* --------------------------------------------------------------------------
     YOUR EXPOSURE SHAPE — the personalizer. Turns the two theses on the visitor:
     their live local air (Open-Meteo), their distance to the nearest big road
     (Overpass → near-road misallocation), and an estimated recovery window.
     All keyless, all in-browser. Privacy notice shown in the UI.
     -------------------------------------------------------------------------- */
  personalize: {
    consent: "Your location is sent only to free mapping services (Open-Meteo & OpenStreetMap) to look up local air and roads. Nothing is stored, logged, or sent anywhere else — it all runs in your browser.",
    // NO₂ near-road model reused from the air site's gradient (curb→background)
    no2Curb: 56, no2Bg: 18, no2L: 150, resBand: [20, 160],
    pmThr: 12, no2Thr: 25,   // rough repair-range thresholds for the recovery estimate
    placeholder: "Type a city or address — e.g. Columbia, MD"
  },

  references: [
    { tag: "Héritier 2019", text: "Héritier H, et al. A systematic analysis of mutual effects of transportation noise and air pollution exposure on myocardial infarction mortality (Swiss National Cohort). Eur Heart J. 2019;40(7):598–603." },
    { tag: "WHO 2009", text: "WHO Regional Office for Europe. Night Noise Guidelines for Europe. 2009 — sets a night-noise level protective of sleep and cardiovascular health." },
    { tag: "Daiber 2019", text: "Daiber A, et al. The “exposome” concept — how environmental noise and air pollution share oxidative-stress and inflammatory pathways. Antioxid Redox Signal / Free Radic Biol Med reviews. 2019." },
    { tag: "Hoevenaar 2011", text: "Hoevenaar-Blom MP, et al. Sleep duration and sleep quality in relation to cardiovascular disease (MORGEN study). Sleep. 2011;34(11):1487–1492.", doi: "10.5665/sleep.1382" },
    { tag: "Cai 2017", text: "Cai Y, et al. Long-term exposure to road traffic noise, ambient air pollution, and cardiovascular risk factors in the HUNT and Lifelines cohorts. Eur Heart J. 2017;38(29):2290–2296." },
    { tag: "Thacher 2021", text: "Thacher JD, et al. Road traffic noise, air pollution and cardiometabolic disease — Danish nationwide cohort studies (myocardial infarction, stroke, diabetes, heart failure)." },
    { tag: "Münzel 2021", text: "Münzel T, Sørensen M, Daiber A. Transportation noise pollution and cardiovascular disease. Nat Rev Cardiol. 2021;18(9):619–636.", doi: "10.1038/s41569-021-00532-5" },
    { tag: "Tétreault 2013", text: "Tétreault L-F, Perron S, Smargiassi A. Cardiovascular health, traffic-related air pollution and noise: are associations mutually confounded? A systematic review. Int J Public Health. 2013;58(5):649–666.", doi: "10.1007/s00038-013-0492-z" },
    { tag: "WHO 2018", text: "WHO. Environmental Noise Guidelines for the European Region. 2018." },
    { tag: "WHO 2021", text: "WHO. Global Air Quality Guidelines (PM2.5, NO₂, O₃, …). 2021." },
    { tag: "Vienneau 2015", text: "Vienneau D, et al. The relationship between transportation noise exposure and ischemic heart disease: a meta-analysis. Environ Res. 2015." },
    { tag: "Casey 2017", text: "Casey JA, et al. Race/Ethnicity, Socioeconomic Status, Residential Segregation, and Spatial Variation in Noise Exposure in the Contiguous United States. Environ Health Perspect. 2017.", doi: "10.1289/EHP898" },
    { tag: "Open-Meteo", text: "Open-Meteo Air-Quality API — open, key-free hourly ambient pollutant estimates (CAMS-based). Used in-browser for the live per-site and personalized air readings." },
    { tag: "OpenStreetMap", text: "OpenStreetMap contributors (© ODbL). Nominatim geocoding and the Overpass API provide the address lookup and nearest-road distance for the personalizer." },
    { tag: "Sensors", text: "Author's deployment: NSRT WM4k Type-2 noise meters co-located with PurpleAir PA-Flex2 air sensors across five Howard County, MD sites." },
    { tag: "Lane 2022", text: "Lane HM, et al. Historical Redlining Is Associated with Present-Day Air Pollution Disparities. Environ Sci Technol Lett. 2022.", doi: "10.1021/acs.estlett.1c01012" }
  ],

  methods: [
    "Figures are drawn from the cardiovascular and environmental epidemiology cited; each section links to its source.",
    "The combined-risk tool adds an established noise coefficient (~+8% ischaemic heart disease per 10 dB road-traffic Lden, WHO 2018) and an air coefficient (~+10% cardiovascular mortality per 10 µg/m³ PM2.5) on EXCESS risk.",
    "Adding them is an illustrative simplification: because the two exposures are correlated, real joint effects may be partly shared, additive, or — at the extremes — synergistic. The science of their interaction is still developing.",
    "The neighborhood burden indices are illustrative, grounded in the documented spatial co-occurrence of traffic noise and air pollution.",
    "“On the ground” shows the author's real co-located NSRT WM4k + PurpleAir PA-Flex2 deployment; site coordinates are approximated (~100 m) for privacy. Live air per site and in the personalizer is modeled ambient from the key-free Open-Meteo API, fetched in the visitor's browser; the personalizer's near-road NO₂ uses the same conc(d)=bg+(curb−bg)·e^(−d/L) model as the air site, with road distance from OpenStreetMap. Noise and the author's own sensor readings are shown only once exported — never fabricated.",
    "The Recovery Window is a proposed integrative framing by the author, not an established guideline. The two 24-hour profiles are realistic illustrative shapes, each normalized to an identical 24-hour mean so that only their temporal shape differs; the “recovery window” counts hours when both exposures sit below a repair threshold, and “restoration debt” counts repair-window (night) hours lost to exceedance, annualized. It builds on established mechanisms (nocturnal noise blunts the night-time blood-pressure dip; both exposures drive shared oxidative-stress/inflammatory pathways) — the metric itself is a hypothesis to be tested against cohort outcomes.",
    "Everything runs in your browser; no data is collected."
  ],

  author: {
    name: "Chandra Prakash Choudhary",
    role: "Graduate Research Assistant",
    affiliation: "Johns Hopkins Bloomberg School of Public Health",
    school: "JHU Whiting School of Engineering",
    pi: "Dr. Ana M. Rule",
    bio: "studying how the city's overlapping exposures — the noise we stop hearing and the air we can't see — together shape cardiovascular and public health, with sensor networks across Baltimore."
  }
};

window.BOTH_DATA = BOTH_DATA;
