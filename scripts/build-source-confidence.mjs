// Wekelijkse herberekening van de bronstatus per gemeente (data/source-confidence-municipalities.json).
// Bronset per gemeente (gedocumenteerd, reproduceerbaar):
//   1. officiële URL's van de regelrecords (data/regulations.json),
//   2. officiële bronnen uit het bronregister (data/source-registry/bronregister-342.json),
//   3. de CVDR-bronnen uit de bronaudit van augustus 2026 (data/source-audit-runtime-*.json).
// Controle:
//   - CVDR-regeling (lokaleregelgeving.overheid.nl): via SRU wordt nagegaan of er op de peildatum een geldende versie is
//     en of die binnen 60 dagen afloopt.
//   - Overige pagina's: HTTP-controle. 404/410 = verdwenen. Blokkades (403/429), time-outs en serverfouten
//     betekenen "niet automatisch te controleren" en tellen niet als signaal.
// Kleur per bron: groen = actueel; oranje = aandacht (loopt binnenkort af, opvolger nog niet zichtbaar);
// rood = niet meer geldend of pagina verdwenen. Elke run zet de controledatum op de peildatum.
import fs from 'node:fs';
import { search, all, first, CVDR } from './lib/sru.mjs';

const today = process.env.PEILDATUM || new Date().toISOString().slice(0, 10);
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const soon = addDays(today, 60);
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));

const munis = read('data/municipalities-2026.json').municipalities;
const sources = new Map(); // code -> Map(url -> {url, label})
const add = (code, url, label) => {
  if (!code || !/^https?:\/\//.test(url || '')) return;
  const m = sources.get(code) || new Map(); sources.set(code, m);
  const key = url.replace(/\/$/, '');
  if (!m.has(key)) m.set(key, { url, label: label || null });
};
for (const r of read('data/regulations.json').records || []) {
  for (const f of ['officialRegulationUrl', 'officialInformationUrl', 'officialApplicationUrl']) add(r.municipalityCode, r[f], r.title);
}
for (const r of read('data/source-registry/bronregister-342.json').records || []) {
  for (const s of r.sources || []) if (s.official) add(r.municipalityCode, s.url, null);
}
for (const f of fs.readdirSync('data').filter(f => /^source-audit-runtime-\d+\.json$/.test(f))) {
  for (const s of read(`data/${f}`).r || []) add(s.m, s.u, null);
}

const cvdrId = url => (String(url).match(/lokaleregelgeving\.overheid\.nl\/(CVDR\d+)/i) || [])[1] || null;

async function checkCvdr(id) {
  const { records } = await search({ endpoint: CVDR, query: `dcterms.identifier="${id}*"`, pageSize: 100, max: 200 });
  const versions = records.map(r => ({
    id: first(r, 'identifier'), title: first(r, 'title'),
    from: first(r, 'inwerkingtredingDatum') || null, until: first(r, 'uitwerkingtredingDatum') || null
  })).filter(v => v.id.startsWith(id + '_'));
  if (!versions.length) return { color: 'red', why: 'Regeling niet gevonden in Lokale Regelgeving' };
  const title = versions[0].title;
  const current = versions.find(v => (!v.from || v.from <= today) && (!v.until || v.until > today));
  const future = versions.find(v => v.from && v.from > today);
  if (!current) return { color: future ? 'orange' : 'red', title, why: future ? `Nieuwe versie treedt in werking op ${future.from}` : 'Regeling is niet meer geldend' };
  if (current.until && current.until <= soon && !future) return { color: 'orange', title, why: `Geldende versie loopt af op ${current.until}; opvolger nog niet gepubliceerd` };
  return { color: 'green', title };
}

async function checkUrl(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const r = await fetch(url, { method, redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; woningencheck.nl-bronnencontrole/1.0; +https://woningencheck.nl)' } });
      if (r.ok) return { color: 'green' };
      if (r.status === 404 || r.status === 410) { if (method === 'GET') return { color: 'red', why: `Pagina niet meer gevonden (HTTP ${r.status})` }; continue; }
      if (method === 'GET') return { color: 'unchecked', why: `Niet automatisch te controleren (HTTP ${r.status})` };
    } catch (e) { if (method === 'GET') return { color: 'unchecked', why: 'Niet automatisch te controleren (geen antwoord)' }; }
  }
  return { color: 'unchecked' };
}

const jobs = [];
for (const [code, m] of sources) for (const s of m.values()) jobs.push({ code, ...s });
const cache = new Map();
let i = 0;
async function worker() {
  while (i < jobs.length) {
    const j = jobs[i++];
    const id = cvdrId(j.url);
    const key = id || j.url;
    if (!cache.has(key)) cache.set(key, (id ? checkCvdr(id) : checkUrl(j.url)).catch(e => ({ color: 'unchecked', why: 'Niet automatisch te controleren' })));
    Object.assign(j, await cache.get(key));
  }
}
await Promise.all(Array.from({ length: 8 }, worker));

const out = {}; const counts = { green: 0, orange: 0, red: 0, unchecked: 0 };
for (const mu of munis) {
  const list = jobs.filter(j => j.code === mu.code);
  const c = k => list.filter(j => j.color === k).length;
  for (const k of Object.keys(counts)) counts[k] += c(k);
  out[mu.code] = {
    g: c('green'), o: c('orange'), r: c('red'), u: c('unchecked'), n: list.length, d: addDays(today, 7),
    i: list.filter(j => j.color === 'orange' || j.color === 'red').map(j => ({ c: j.color, t: j.title || j.label || new URL(j.url).hostname, w: j.why, u: j.url }))
  };
}
fs.writeFileSync('data/source-confidence-municipalities.json', JSON.stringify({ v: '2', verified: today, records: jobs.length, counts, method: 'scripts/build-source-confidence.mjs (wekelijks via weekly-watch.yml)', municipalities: out }) + '\n');
console.log(JSON.stringify({ peildatum: today, bronnen: jobs.length, ...counts }));
for (const j of jobs.filter(j => j.color === 'orange' || j.color === 'red')) console.log(`${j.color.toUpperCase()} | ${j.code} | ${j.title || j.url} | ${j.why}`);
