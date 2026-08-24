# Still Listening — Environmental Noise & Health Communication Layer

Scroll-driven public communication of environmental noise exposure and its health effects.
Renders measured monitoring data against WHO reference values for a non-technical audience,
with every displayed fact traceable to a citation held in a single source-of-truth module.

Three linked experiences: **noise** (`/`), **air quality** (`/air`), and a **combined**
exposure view (`/combined`).

---

## 1. Executive Summary & Problem Statement

### What this repository is, stated plainly

This is a **science-communication deliverable**, not an analysis engine. The acoustic
computation lives in the companion
[noise-analysis-platform](https://cpchoudhary2024-noise-analysis-platform.hf.space); this
repository is the public-facing layer over it. That division is deliberate and is the
governing design constraint: the browser presents numbers, it does not derive compliance
findings.

### The communication challenge

Environmental noise is the second-largest environmental cause of health burden in Western
Europe after air pollution, and the least legible to the people it affects. The reasons are
technical, and each one defeats plain-language explanation:

**The unit is logarithmic and counter-intuitive.** A 10 dB increase is roughly a doubling of
perceived loudness but a tenfold increase in acoustic energy. Nothing in everyday experience
prepares a reader for that, and stating it as a sentence does not fix it.

**The governing metrics are constructed, not measured.** L<sub>den</sub> is a
duration-weighted 24-hour average that adds +5 dB to evening and +10 dB to night readings
before averaging. No instrument ever displays it. A resident comparing a meter reading on
their phone against the WHO 53 dB guideline is comparing two quantities that are not on the
same scale.

**The harm mechanism is nocturnal and unconscious.** The dominant pathway — sleep
fragmentation, autonomic arousal, sustained cardiovascular load — operates on people who are
asleep and therefore cannot report it. Self-reported annoyance systematically understates
exposure among precisely the population most affected.

### Technical objective

Make a constructed acoustic metric and a non-linear unit intuitively legible without
distorting either, and present measured community data against the correct reference value
for the correct metric — while making the limits of what a browser-based demonstration can
claim explicit at the point of display.

### Impact

The site supports a community monitoring study by giving residents a way to understand what
was measured at their own sites. Communicating a technical finding to a non-technical
stakeholder is a required competency in environmental practice, and the constraint here is
identical to the constraint in a public meeting: the explanation must be simplified without
becoming wrong.

---

## 2. Regulatory & Industry Standards Alignment

### Reference values displayed

| Criterion | Value | Metric | Source |
|---|---|---|---|
| Road traffic | 53 dB | L<sub>den</sub> | WHO Environmental Noise Guidelines for the European Region (2018) |
| Road traffic, night | 45 dB | L<sub>night</sub> | WHO 2018 |
| Railway | 54 / 44 dB | L<sub>den</sub> / L<sub>night</sub> | WHO 2018 |
| Aircraft | 45 / 40 dB | L<sub>den</sub> / L<sub>night</sub> | WHO 2018 |
| Bedroom, sleep protection | 30 dB L<sub>Aeq</sub>, 45 dB L<sub>Amax</sub> | indoor | WHO Night Noise Guidelines (2009) |

The night-noise reference line on the "Measuring the Invisible" chart is fixed at **45 dB
L<sub>night</sub>** and is labelled with the metric it applies to.

### Metric integrity in presentation

Site bars are plotted on **L<sub>night</sub>**, and the WHO reference line shown beside them
is the L<sub>night</sub> guideline. A chart that plotted measured levels against the
L<sub>den</sub> 53 dB guideline would be comparing a measured quantity against a
penalty-weighted one — the single most common error in public noise communication, and the
one this layer exists to avoid reproducing at scale.

### ISO 1996

Metric definitions follow ISO 1996-1. The site does not assert ISO compliance; ISO 1996 is a
methodology standard and sets no universal legal limits.

### Explicit non-claims

- **The microphone tool is uncalibrated.** It reports **relative** level, not true SPL. This
  is stated in the interface at the point of use, not in a footnote. A phone or laptop
  microphone has unknown frequency response and automatic gain control; presenting its
  output as a calibrated measurement would be indefensible.
- **Placeholder data is labelled as illustrative** wherever real measurements are not yet
  loaded, and the disclaimer is removed automatically once real data is present.
- **No compliance determination is made.** The site displays exposure against guideline
  values; it does not assess regulatory compliance.

### Participant privacy

The build pipeline enforces two rules that are structural rather than editorial:

- **No street addresses.** Site labels are generic (`"Site B · Columbia, MD"`).
- **Coordinates are offset 0.6–0.9 km** from the actual monitored residence before they
  reach the map.

Raw exports and API credentials never reach the browser: the build script runs locally and
emits only an aggregated JSON artifact.

---

## 3. Technical Methodology & Mathematical Framework

### Architecture

```
NSRT sensor exports (./data-raw/)  ─┐
                                     ├─►  node build-data.js  ─►  data-live.json  ─►  browser
PurpleAir API (optional, key-gated) ─┘         (run locally)         (committed)
```

The public site loads **only** `data-live.json`. Raw exports and API keys stay on the build
machine. The acoustic aggregation happens in `build-data.js` at build time, not in the
browser.

### Acoustic computation performed at build time

Energy averaging, per ISO 1996-1:

```
LAeq = 10 · log₁₀( (1/N) · Σ 10^(Lᵢ/10) )        [dB(A)]
```

L<sub>den</sub>, per EU Directive 2002/49/EC Annex I:

```
Lden = 10 · log₁₀( [12·10^(Lday/10) + 4·10^((Lev+5)/10) + 8·10^((Lnight+10)/10)] / 24 )
```

Weighting is by **window duration in hours**, not sample count.

### Diurnal representation

The map time-slider and radial clock apply 24 hourly dB offsets to each site's
L<sub>night</sub>. A typical urban diurnal curve ships as the default and is replaced by
measured data where available:

```js
diurnal: [1,0,0,1,2,4, 8,11,12,10,8,8, 8,8,8,9, 11,13,12,9, 6,4,3,2]
```

### Rendering

Nine visualizations are implemented in **Canvas 2D** with no WebGL and no charting library.
The combined view adds a `city3d.js` scene. Scroll orchestration uses GSAP with Lenis for
smooth scrolling; Leaflet renders the map.

GSAP and Lenis are **progressive enhancements**: if either fails to load, the site remains
functional. Motion is disabled automatically under `prefers-reduced-motion`.

### Audio

All audio is **user-initiated**; nothing autoplays. The demonstrations — pure tone,
hearing-range sweep, a 45 dB versus 75 dB comparison, tinnitus simulation, and speech
masking — are **synthesized in-browser** via the Web Audio API. No audio files are shipped.

The "Become the sensor" panel uses the visitor's microphone for a live meter and
spectrogram. Audio is **never recorded, transmitted, or stored**; all processing remains in
the browser, and the feature requires a secure context (`localhost` or `https://`).

### Limitations and assumptions

- **Synthesized demonstrations reproduce relative relationships, not absolute levels.**
  Playback level depends entirely on the visitor's hardware and volume setting.
- **The microphone meter is uncalibrated** — unknown frequency response, unknown gain.
- **Site coordinates are intentionally displaced** and must not be used to locate a
  monitoring position.
- **Displayed values are period aggregates.** A site can sit below a guideline on its
  average while spending real time above the level.
- **WHO guidelines are long-term averages**; any monitoring deployment is finite.
- **No source attribution.** A source-blind meter cannot attribute noise to a source.

### Verification

This repository has **no automated test suite**, and that is a deliberate scope boundary
rather than an omission: the acoustic math it presents is computed and tested upstream in
the noise-analysis-platform, whose domain suite (21 tests) validates energy averaging,
L<sub>dn</sub>/L<sub>den</sub> duration weighting, and the +10 dB night penalty against
hand-computed and published reference values.

Manual verification before publishing:

1. Confirm `data-live.json` regenerates without error from the current exports.
2. Confirm the WHO reference line reads 45 dB and is labelled `Lnight`.
3. Confirm site labels carry no street address and coordinates are offset.
4. Confirm the illustrative-data disclaimer state matches `hasRealData`.
5. Confirm the site renders with GSAP and Lenis blocked.
6. Confirm motion is suppressed under `prefers-reduced-motion`.

---

## 4. Data Schema & Engineering Units

### `data-live.json` — site record

| Field | Definition | Units |
|---|---|---|
| `name` | Generic site label; never a street address | text |
| `lat`, `lng` | Map coordinates, **offset 0.6–0.9 km** from the true position | decimal degrees |
| `lden` | Day–evening–night level | dB(A) |
| `lnight` | Night-period energy average | dB(A) |
| `diurnal` | 24 hourly offsets applied to `lnight` | dB |

### Study block

| Field | Definition |
|---|---|
| `hasRealData` | Controls the illustrative-data disclaimer |
| `studyName` | Source study identifier |
| `institution` | Attribution |
| `siteCount` | Number of monitored sites |
| `unit` | Display unit (`dB`) |
| `center` | Default map view |

### Air quality view (`/air`)

| Variable | Definition | Units |
|---|---|---|
| `pm25` | Fine particulate concentration | µg/m³ |
| WHO 24-hour guideline | 15 | µg/m³ |
| WHO annual guideline | 5 | µg/m³ |
| EPA 24-hour NAAQS | 35 | µg/m³ |

### Sources

| Source | Role |
|---|---|
| **NSRT sound level sensors** | Primary acoustic measurements |
| **PurpleAir API** | Optional co-located PM2.5 (key-gated; skipped when unset) |
| **WHO 2018 / 2009 guidelines** | Reference values |
| **EU Directive 2002/49/EC** | L<sub>den</sub> definition |

Reference: 0 dB(A) corresponds to a sound pressure of 20 µPa.

---

## 5. Verification & Reproduction Instructions

### Run locally

No build step and no dependencies are required to view the site.

```bash
# Option A — open directly
open index.html

# Option B — local server (recommended; required for microphone features)
python3 -m http.server 8000
# then visit http://localhost:8000
```

Microphone features require a secure context and will not work from a bare `file://` open.
An internet connection is needed on first load for the CDN assets (GSAP, Lenis, Leaflet,
Google Fonts).

### Regenerate the data artifact

```bash
node build-data.js
```

Reads sensor exports from `./data-raw/`, performs the acoustic aggregation, and writes
`data-live.json`. Configure sites in the `SITES` array at the top of `build-data.js`:

| Field | Requirement |
|---|---|
| `name` | Generic label — **no street addresses** |
| `lat`, `lng` | Coordinates **offset 0.6–0.9 km** from the real position |
| `csv` | Export filename in `./data-raw/` |
| `purpleAirIndex` | PurpleAir sensor index, or `null` to skip air data |

See [DATA-INGEST.md](DATA-INGEST.md) for the full procedure.

### Load measured data

Set `hasRealData: true` in the `baltimore` block of `js/data.js`. The chart then reads each
site's `lnight`, holds the WHO reference line at 45 dB, and removes the illustrative-values
disclaimer.

Exporting a per-site summary from a pandas workflow:

```python
(df.groupby("site")
   .agg(lden=("lden", "mean"), lnight=("lnight", "mean"))
   .round(0).reset_index()
   .to_dict("records"))
```

### Deploy

Static site; any host works. No environment variables, no backend, no server code.

```bash
vercel                      # framework preset: "Other"
```

Netlify (drag the folder to app.netlify.com/drop) and GitHub Pages (`main` branch, root)
both work unchanged.

---

## Repository layout

```
index.html          Page structure and narrative copy (7 chapters + hero + about)
css/styles.css      Design system, layout, responsive rules, reduced-motion
js/
  data.js           SINGLE SOURCE OF TRUTH — facts, citations, glossary,
                    story thread, methods note, and the measured-data slot
  viz.js            Nine Canvas-2D visualizations (no WebGL, no libraries)
  audio.js          Web Audio synthesis + live microphone analyser
  main.js           Data → DOM wiring, interactive tools, scroll logic
air/                Air quality experience
combined/           Combined noise + air exposure view (adds city3d.js)
build-data.js       Local build pipeline → data-live.json
DATA-INGEST.md      Data ingestion procedure
```

**Every fact, number, and citation lives in `js/data.js`.** Nothing scientific is hard-coded
in the HTML: change it in one place and it updates across the page.

## Related

Acoustic computation, compliance assessment, and the validated domain math live in the
**noise-analysis-platform** repository. This repository presents its outputs.

## Disclaimer

Public science communication. Displayed values are illustrative unless `hasRealData` is set.
The microphone meter is uncalibrated and reports relative level, not true sound pressure.
Nothing here constitutes a compliance determination or an acoustic survey. Site coordinates
are deliberately offset and must not be used to locate a monitoring position.

Supports a community noise study at the Johns Hopkins Bloomberg School of Public Health.
