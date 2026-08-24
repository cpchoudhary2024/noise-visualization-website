#!/usr/bin/env node
// Copyright (c) 2026 Chandra Prakash Choudhary. All rights reserved.
/* ============================================================================
   build-data.js — THE REAL-DATA SNAPSHOT PIPELINE
   ----------------------------------------------------------------------------
   Turns your real CHARMED deployment exports into a single committed file,
   `data-live.json`, that the site loads at runtime. No API keys ever reach the
   browser; the public site only ever sees this pre-computed JSON.

   WHAT IT DOES
     1. Reads one NSRT WM4k CSV export per site from ./data-raw/  (you drop
        these in after exporting from the monitor's cloud portal).
     2. Computes the WHO-standard acoustic metrics from the 1-minute LAeq
        samples: Lnight (23:00–07:00), Lday, Levening, Lden, and a 24-hour
        diurnal curve.
     3. (Optional) Fetches the co-located PurpleAir 24-h PM2.5 for each site,
        IF you set PURPLEAIR_API_KEY and give each site a `purpleAirIndex`.
     4. Writes ./data-live.json with full provenance (generated date, the
        night measured, sample counts, sources).

   HOW TO RUN
       node build-data.js                 # uses ./data-raw/*.csv if present
       PURPLEAIR_API_KEY=xxxx node build-data.js   # also pulls air data

   If no CSVs are found it writes a SAFE placeholder file (hasRealData:false)
   that mirrors the illustrative values already on the site — so the pipeline
   is always testable and the site never breaks.

   See DATA-INGEST.md for the exact export steps.
   ============================================================================ */

"use strict";

const fs = require("fs");
const path = require("path");
const https = require("https");

const RAW_DIR = path.join(__dirname, "data-raw");
const OUT_FILE = path.join(__dirname, "data-live.json");

/* ----------------------------------------------------------------------------
   SITE REGISTRY
   ----------------------------------------------------------------------------
   One entry per co-located NSRT + PurpleAir site. Edit these to match your
   real deployment. Coordinates here are deliberately SCRAMBLED ~0.6–0.9 km
   from the true homes to protect residents (same approach as the live site).

   - csv:           filename inside ./data-raw/ for this site's NSRT export.
   - purpleAirIndex: the PurpleAir sensor's numeric index (from the URL on
                     map.purpleair.com, e.g. ...?select=12345). Leave null to
                     skip air data for this site.
   -------------------------------------------------------------------------- */
// PRIVACY: these coordinates carry a randomised 0.6-0.9 km offset from the real
// monitoring positions and must never be replaced with true home locations.
// See DATA-INGEST.md.
const SITES = [
  { name: "Site A · Clarksville, MD", lat: 39.2124, lng: -76.9262, csv: "site-A.csv", purpleAirIndex: null },
  { name: "Site B · Columbia, MD",    lat: 39.1853, lng: -76.893, csv: "site-B.csv", purpleAirIndex: null },
  { name: "Site C · Columbia, MD",    lat: 39.1902, lng: -76.9093, csv: "site-C.csv", purpleAirIndex: null },
  { name: "Site D · Columbia, MD",    lat: 39.1844, lng: -76.8915, csv: "site-D.csv", purpleAirIndex: null },
  { name: "Site E · Columbia, MD",    lat: 39.1932, lng: -76.9021, csv: "site-E.csv", purpleAirIndex: null }
];

const CENTER = [39.196, -76.911]; // map centre — Howard County, MD

/* Fallback illustrative values (kept in sync with js/data.js). Used only when
   a site has no CSV, so the site degrades gracefully to its current state. */
const PLACEHOLDER = {
  "Site A · Clarksville, MD": 46,
  "Site B · Columbia, MD": 52,
  "Site C · Columbia, MD": 50,
  "Site D · Columbia, MD": 53,
  "Site E · Columbia, MD": 49
};
const PLACEHOLDER_DIURNAL = [1,0,0,1,2,4, 8,11,12,10,8,8, 8,8,8,9, 11,13,12,9, 6,4,3,2];

/* ===========================================================================
   ACOUSTIC MATH (all energy-based, per IEC/WHO)
   =========================================================================== */
// Energy-average a list of A-weighted levels (dB) → Leq.
function leq(levels) {
  if (!levels.length) return null;
  const sum = levels.reduce((a, L) => a + Math.pow(10, L / 10), 0);
  return 10 * Math.log10(sum / levels.length);
}

// WHO day/evening/night windows (local clock hours).
const isDay     = (h) => h >= 7  && h < 19;   // 07:00–19:00
const isEvening = (h) => h >= 19 && h < 23;   // 19:00–23:00
const isNight   = (h) => h >= 23 || h < 7;    // 23:00–07:00

// Lden — day-evening-night level with +5 dB evening / +10 dB night penalties.
function lden(Lday, Leve, Lnight) {
  const e = (L, pen) => (L == null ? 0 : Math.pow(10, (L + pen) / 10));
  const energy = (12 * e(Lday, 0) + 4 * e(Leve, 5) + 8 * e(Lnight, 10)) / 24;
  return energy > 0 ? 10 * Math.log10(energy) : null;
}

/* ===========================================================================
   CSV PARSING — deliberately tolerant of whatever the NSRT portal exports.
   Auto-detects a timestamp column and a level (LAeq / dBA) column.
   =========================================================================== */
function detectDelimiter(headerLine) {
  const counts = { ",": (headerLine.match(/,/g) || []).length,
                   ";": (headerLine.match(/;/g) || []).length,
                   "\t": (headerLine.match(/\t/g) || []).length };
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || ",";
}

function parseTimestamp(raw) {
  if (!raw) return null;
  let s = raw.trim().replace(/"/g, "");
  // Native parse first (handles ISO 8601 and many locale formats).
  let d = new Date(s);
  if (!isNaN(d)) return d;
  // Try "YYYY-MM-DD HH:MM[:SS]" with a space → ISO.
  d = new Date(s.replace(" ", "T"));
  if (!isNaN(d)) return d;
  // Try "MM/DD/YYYY HH:MM[:SS]".
  const m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (m) {
    let [, mo, da, yr, hh, mm, ss] = m;
    if (yr.length === 2) yr = "20" + yr;
    return new Date(+yr, +mo - 1, +da, +hh, +mm, +(ss || 0));
  }
  return null;
}

function parseSiteCsv(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lines.length < 2) throw new Error("empty CSV");

  // The header may not be the first line (portals sometimes prepend metadata).
  // Find the first line that looks like a header (has a time-ish + a level-ish word).
  let headerIdx = 0;
  for (let i = 0; i < Math.min(lines.length, 15); i++) {
    if (/time|date|timestamp/i.test(lines[i]) && /(laeq|dba|db\b|leq|level|spl)/i.test(lines[i])) { headerIdx = i; break; }
  }
  const delim = detectDelimiter(lines[headerIdx]);
  const header = lines[headerIdx].split(delim).map((h) => h.trim().replace(/"/g, ""));

  const timeCol = header.findIndex((h) => /time|date|timestamp/i.test(h));
  // Prefer an explicit A-weighted equivalent level; fall back to anything dB-ish.
  let levelCol = header.findIndex((h) => /laeq/i.test(h));
  if (levelCol < 0) levelCol = header.findIndex((h) => /\bleq\b|dba|db\(a\)/i.test(h));
  if (levelCol < 0) levelCol = header.findIndex((h) => /\bdb\b|level|spl/i.test(h));
  if (timeCol < 0 || levelCol < 0)
    throw new Error(`could not find time/level columns in header: ${header.join(" | ")}`);

  // Bucket levels by clock hour and by WHO window.
  const byHour = Array.from({ length: 24 }, () => []);
  const dayL = [], eveL = [], nightL = [];
  const nightDates = {};
  let parsed = 0;

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cells = lines[i].split(delim);
    if (cells.length <= Math.max(timeCol, levelCol)) continue;
    const ts = parseTimestamp(cells[timeCol]);
    const L = parseFloat(String(cells[levelCol]).replace(/[^0-9.\-]/g, ""));
    if (!ts || !isFinite(L) || L < 10 || L > 140) continue;
    const h = ts.getHours();
    byHour[h].push(L);
    if (isDay(h)) dayL.push(L);
    else if (isEvening(h)) eveL.push(L);
    else { nightL.push(L); // attribute a night to the date it mostly belongs to (the evening of)
      const d = new Date(ts); if (h < 7) d.setDate(d.getDate() - 1);
      nightDates[d.toISOString().slice(0, 10)] = (nightDates[d.toISOString().slice(0, 10)] || 0) + 1; }
    parsed++;
  }

  const Lday = leq(dayL), Leve = leq(eveL), Lnight = leq(nightL);
  const hourLeq = byHour.map((arr) => leq(arr));
  // Diurnal stored as additive offsets from Lnight (matches site’s existing format).
  const base = Lnight != null ? Lnight : (leq([].concat(...byHour)) || 50);
  const diurnal = hourLeq.map((v) => v == null ? 0 : Math.round((v - base) * 10) / 10);

  // The single night with the most samples is the one we headline.
  const nightOf = Object.keys(nightDates).sort((a, b) => nightDates[b] - nightDates[a])[0] || null;

  return {
    lnight: Lnight != null ? Math.round(Lnight * 10) / 10 : null,
    lden:   lden(Lday, Leve, Lnight) != null ? Math.round(lden(Lday, Leve, Lnight) * 10) / 10 : null,
    diurnal,
    samples: parsed,
    nightSamples: nightL.length,
    nightOf
  };
}

/* ===========================================================================
   PURPLEAIR (optional) — server-side fetch, key never leaves this machine.
   =========================================================================== */
function fetchPurpleAir(index, apiKey) {
  return new Promise((resolve) => {
    const opts = {
      hostname: "api.purpleair.com",
      path: `/v1/sensors/${index}?fields=pm2.5_24hour,humidity,last_seen,name`,
      headers: { "X-API-Key": apiKey }
    };
    https.get(opts, (res) => {
      let body = "";
      res.on("data", (d) => (body += d));
      res.on("end", () => {
        try {
          const j = JSON.parse(body);
          const s = j.sensor || {};
          resolve({ pm25: s["pm2.5_24hour"] ?? null, lastSeen: s.last_seen ?? null });
        } catch (e) { resolve(null); }
      });
    }).on("error", () => resolve(null));
  });
}

/* ===========================================================================
   MAIN
   =========================================================================== */
async function main() {
  const apiKey = process.env.PURPLEAIR_API_KEY || null;
  const hasRaw = fs.existsSync(RAW_DIR);
  let anyReal = false;
  const warnings = [];

  const sites = [];
  for (const site of SITES) {
    const out = { name: site.name, lat: site.lat, lng: site.lng };
    const csvPath = hasRaw ? path.join(RAW_DIR, site.csv) : null;

    if (csvPath && fs.existsSync(csvPath)) {
      try {
        const m = parseSiteCsv(csvPath);
        if (m.lnight != null) {
          Object.assign(out, m);
          anyReal = true;
          console.log(`✓ ${site.name}: Lnight ${m.lnight} dB · Lden ${m.lden} dB · ${m.samples} samples · night of ${m.nightOf}`);
        } else {
          warnings.push(`${site.name}: parsed but no night-time samples found`);
        }
      } catch (e) {
        warnings.push(`${site.name}: ${e.message}`);
      }
    }

    // Fall back to illustrative values for any site without usable real data.
    if (out.lnight == null) {
      out.lnight = PLACEHOLDER[site.name] ?? 50;
      out.diurnal = PLACEHOLDER_DIURNAL.slice();
      out.placeholder = true;
    }

    // PurpleAir (optional)
    if (apiKey && site.purpleAirIndex) {
      const air = await fetchPurpleAir(site.purpleAirIndex, apiKey);
      if (air) { out.pm25 = air.pm25; }
      else warnings.push(`${site.name}: PurpleAir fetch failed for index ${site.purpleAirIndex}`);
    }

    sites.push(out);
  }

  // Global diurnal = the average of all real per-site curves (else placeholder).
  const realCurves = sites.filter((s) => !s.placeholder && s.diurnal).map((s) => s.diurnal);
  const diurnal = realCurves.length
    ? Array.from({ length: 24 }, (_, h) => Math.round((realCurves.reduce((a, c) => a + (c[h] || 0), 0) / realCurves.length) * 10) / 10)
    : PLACEHOLDER_DIURNAL.slice();

  const nightOf = sites.map((s) => s.nightOf).filter(Boolean).sort().pop() || null;

  const payload = {
    generatedAt: new Date().toISOString(),
    hasRealData: anyReal,
    studyName: "CHARMED",
    institution: "Johns Hopkins Bloomberg School of Public Health",
    instrument: "NSRT WM4k (noise) + PurpleAir (air)",
    metric: "Lnight",
    nightOf,
    siteCount: sites.length,
    realSiteCount: sites.filter((s) => !s.placeholder).length,
    center: CENTER,
    unit: "dB",
    sites,
    diurnal,
    notes: anyReal
      ? "Measured A-weighted Lnight (23:00–07:00) from the author's co-located NSRT WM4k + PurpleAir deployment. Sensor locations offset ~0.7 km to protect residents."
      : "No real exports found in ./data-raw — values are illustrative placeholders. Drop NSRT CSV exports in ./data-raw and re-run to publish measured data.",
    warnings
  };

  fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2));
  console.log(`\n${anyReal ? "✅ REAL" : "⚪ PLACEHOLDER"} data written → data-live.json`);
  console.log(`   ${payload.realSiteCount}/${payload.siteCount} sites with measured data` + (nightOf ? ` · night of ${nightOf}` : ""));
  if (warnings.length) { console.log("\n⚠ warnings:"); warnings.forEach((w) => console.log("   · " + w)); }
  if (!anyReal) console.log("\n→ See DATA-INGEST.md for how to add your real exports.");
}

main().catch((e) => { console.error("build-data failed:", e); process.exit(1); });
