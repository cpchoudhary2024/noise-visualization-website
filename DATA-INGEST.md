# Plugging in your real CHARMED data

The site shows **real measured noise** the moment you drop your sensor exports in
and run one command. Until then it shows clearly-labelled illustrative
placeholders, so nothing ever looks broken or fake.

The whole pipeline is one script — [`build-data.js`](build-data.js) — that reads
your exports, does the WHO acoustic math, and writes
[`data-live.json`](data-live.json). The public website only ever loads that JSON,
so **your API keys and raw data never reach the browser.**

```
  your NSRT exports  ─┐
                      ├─►  node build-data.js  ─►  data-live.json  ─►  the site
  PurpleAir API (opt) ─┘        (you run this)        (committed)      (reads it)
```

---

## Step 1 — Tell the script about your sites (once)

Open [`build-data.js`](build-data.js) and edit the `SITES` array near the top.
For each of your 5 sites set:

| field | what to put |
|---|---|
| `name` | A generic label — **no street addresses** (e.g. `"Site B · Columbia, MD"`). |
| `lat`, `lng` | Coordinates **offset ~0.6–0.9 km** from the real home, to protect residents. |
| `csv` | The filename you'll drop in `./data-raw/` for this site (e.g. `"site-B.csv"`). |
| `purpleAirIndex` | The PurpleAir sensor index (number) — or leave `null` to skip air data. |

> **What's a PurpleAir "index"?** It's the unique ID number of a physical
> sensor — *not* a date or a month of data. Find it at
> [map.purpleair.com](https://map.purpleair.com): click your sensor, and the page
> URL will contain `...?select=12345`. That `12345` is the index. One number per
> sensor, five sensors → five numbers.

---

## Step 2 — Export the noise data from the NSRT monitors

You said you pull noise data from the monitor's **cloud portal (login)**. From
that portal, for each sensor, export the logged levels to **CSV** for the
period you want to feature (at least one full night, 24 h is ideal). Almost every
portal has a *Download / Export CSV* button on the sensor's history view.

The script is **tolerant about the exact format** — it auto-detects the columns —
but it needs, at minimum, these two per row:

1. A **timestamp** column (any of: `Time`, `Date`, `Timestamp`; ISO
   `2026-06-14 23:01:00`, or `06/14/2026 23:01`, both work).
2. An **A-weighted level** column — ideally the 1-minute **L<sub>Aeq</sub>**
   (also accepts headers containing `dBA`, `Leq`, `dB`, `Level`, or `SPL`).

A valid file looks like:

```csv
Timestamp,LAeq (dBA),LAmax
2026-06-14 22:00:00,47.2,55.1
2026-06-14 22:01:00,49.8,58.0
...
```

Save each site's file into the **`data-raw/`** folder, named to match the `csv`
field you set in Step 1 (`site-A.csv`, `site-B.csv`, …).

> If your export looks different (extra header rows, semicolons, a weird level
> column name) — **send me one sample file** and I'll tune the parser to it in a
> minute. That's the one thing I can't guess perfectly without seeing your
> portal's real output.

---

## Step 3 — (Optional) Add the PurpleAir air data

PurpleAir needs a free **read API key** (request it from PurpleAir's contact
form — they email you a `X-API-Key`). Then run with it set:

```bash
PURPLEAIR_API_KEY=YOUR_KEY_HERE node build-data.js
```

The script fetches each site's 24-hour PM2.5 and stores it alongside the noise
data, so the map popups show both noise **and** air per site. Skip this for now
and add it later — noise works without it.

---

## Step 4 — Build & publish

```bash
node build-data.js
```

You'll see something like:

```
✓ Site B · Columbia, MD: Lnight 46.3 dB · Lden 58 dB · 1440 samples · night of 2026-06-14
✅ REAL data written → data-live.json
   5/5 sites with measured data · night of 2026-06-14
```

Commit `data-live.json` (and host it next to `index.html`). The site will now:

- show your **measured L<sub>night</sub>** bars vs the WHO 45 dB line,
- pulse the map markers with your **real diurnal curve**,
- flip every "illustrative placeholder" disclaimer to a green **"Live field
  data · night of …"** provenance stamp,
- plot your real sensors on the reader's "How loud is your night?" result card.

Re-run the script whenever you have a fresh export — that's your "update" button.

---

## What the script computes (so it's defensible)

All energy-based, per WHO / IEC convention:

- **L<sub>night</sub>** — energy-average L<sub>Aeq</sub> over **23:00–07:00**.
- **L<sub>den</sub>** — day (07–19) + evening (19–23, **+5 dB**) + night (23–07,
  **+10 dB**) penalised 24-h level.
- **Diurnal curve** — per-hour L<sub>eq</sub>, stored as offsets from each site's
  L<sub>night</sub>, driving the 24-hour map slider and radial clock.

Sites without a usable CSV fall back to illustrative values and are flagged
`placeholder: true`, so a half-finished export never silently corrupts the story.

---

### Note on serving
`data-live.json` is fetched at runtime, so view the site over **http(s)** (any
static host, or `python3 -m http.server` locally) — not `file://`, where browsers
block local fetches. On `file://` the site safely falls back to placeholders.
