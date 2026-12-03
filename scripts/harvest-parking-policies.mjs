// Oogst per gemeente de geldende officiële regelingen over parkeren op eigen terrein:
// uitweg-/inritbeleid en parkeernormen/parkeerbeleid, uit Lokale Regelgeving (CVDR).
// Uitvoer: data/parking-policies.json. Draait wekelijks via .github/workflows/weekly-watch.yml.
// Het bestand bevat verwijzingen naar officiële regelingen, geen juridische conclusies.
import fs from 'node:fs';
import { search, first, all, attr, CVDR } from './lib/sru.mjs';

const today = process.env.PEILDATUM || new Date().toISOString().slice(0, 10);
const munis = JSON.parse(fs.readFileSync('data/municipalities-2026.json', 'utf8')).municipalities;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const byName = new Map(munis.map(m => [norm(m.name), m]));
// CVDR gebruikt soms een andere schrijfwijze dan CBS.
const ALIAS = { sgravenhage: 'sgravenhage', denhaag: 'sgravenhage', shertogenbosch: 'shertogenbosch', denbosch: 'shertogenbosch' };
const findMuni = c => byName.get(norm(c)) || byName.get(ALIAS[norm(c)] || '') || null;

const QUERY = 'title any "parkeernormen parkeernorm parkeerbeleid parkeernota parkeerbeleidsplan parkeerbeleidsregels parkeerregels parkeren parkeervoorzieningen uitweg uitwegen uitwegvergunning uitrit uitritten inrit inritten"';

// Indeling op titel. Volgorde telt: uitsluiten eerst.
const EXCLUDE = /(belasting|tarie|leges|parkeervergunning|vergunninghouder|bewonersvergunning|gehandicapt|blauwe zone|betaald parkeren|parkeerverordening|parkeerapparatuur|vrachtauto|vrachtwagen|kampeer|caravan|aanhangwagen|camper|evenement|fiets|deelauto|laadpa|laadstation|elektrisch|ontheffing|garage[- ]?verordening|parkeerterrein .*sluit|aanwijzing.*parkeer|verkeersbesluit|handhaving|naheffing|wielklem|wegsleep|mandaat|mandater|uitvoeringsbesluit|aanwijzingsbesluit|grote voertuigen|verordening op het gebruik|parkeerschijf|parkeerduur|venstertijd)/i;
const UITWEG = /(uitweg|uitrit|inrit)/i;
const NORMEN = /(parkeernorm|parkeernota|parkeerbeleid|parkeerkencijfer|parkeerbehoefte|parkeerfonds|parkeercompensatie|afkoop\w* parkeer|parkeer\w* afkoop|nota parkeren|beleidsregels? parkeren|parkeren bij ruimtelijke|parkeren in ruimtelijke|parkeren op eigen terrein|parkeervoorzieningen|parkeerregels)/i;

const { total, records } = await search({ endpoint: CVDR, query: QUERY });
const found = [];
for (const r of records) {
  const id = first(r, 'identifier');
  const title = first(r, 'title');
  const creator = first(r, 'creator');
  const orgType = first(r, 'organisatietype');
  const start = first(r, 'inwerkingtredingDatum');
  const end = first(r, 'uitwerkingtredingDatum');
  if (orgType && orgType !== 'Gemeente') continue;
  if (end && end < today) continue; // niet meer geldend
  if (start && start > today) continue; // nog niet in werking: apart te melden door de weekronde
  if (EXCLUDE.test(title)) continue;
  const kind = UITWEG.test(title) ? 'uitweg' : NORMEN.test(title) ? 'parkeernormen' : null;
  if (!kind) continue;
  const m = findMuni(creator);
  if (!m) continue; // opgeheven gemeente of geen gemeente
  const base = id.replace(/_\d+$/, '');
  const version = Number((id.match(/_(\d+)$/) || [])[1] || 1);
  found.push({
    municipalityCode: m.code, municipalityName: m.name, kind, cvdr: base, version, title,
    ratifiedBy: first(r, 'isRatifiedBy') || null, validFrom: start || null, validUntil: end || null,
    omgevingswet: first(r, 'omgevingswet') || null,
    url: `https://lokaleregelgeving.overheid.nl/${base}`
  });
}
// Per regeling alleen de hoogste geldende versie.
const latest = new Map();
for (const f of found) { const k = f.cvdr; if (!latest.has(k) || latest.get(k).version < f.version) latest.set(k, f); }
const byMuni = {};
for (const f of [...latest.values()].sort((a, b) => (b.validFrom || '').localeCompare(a.validFrom || ''))) {
  (byMuni[f.municipalityCode] ??= { municipalityName: f.municipalityName, uitweg: [], parkeernormen: [] })[f.kind].push({
    cvdr: f.cvdr, title: f.title, url: f.url, validFrom: f.validFrom, validUntil: f.validUntil, ratifiedBy: f.ratifiedBy, omgevingswet: f.omgevingswet
  });
}
const out = {
  schemaVersion: '1.0.0',
  peildatum: today,
  source: 'Lokale Regelgeving (CVDR) via SRU zoekservice.overheid.nl',
  query: QUERY,
  method: 'Titelzoekvraag; geldend op peildatum; gemeenten volgens CBS-indeling 2026; per CVDR-regeling de hoogste versie; uitsluitingen voor parkeervergunningen, tarieven en verkeersbesluiten.',
  caveat: 'Verwijzingen naar officiële regelingen, automatisch geselecteerd op titel. Geen juridische conclusie; de regeling zelf en de gemeente zijn leidend. Een ontbrekende regeling betekent niet dat er geen regels zijn: de uitwegregels kunnen in de APV of het omgevingsplan staan.',
  rawHits: total,
  counts: {
    municipalities: Object.keys(byMuni).length,
    withUitweg: Object.values(byMuni).filter(x => x.uitweg.length).length,
    withParkeernormen: Object.values(byMuni).filter(x => x.parkeernormen.length).length,
    regulations: latest.size
  },
  municipalities: byMuni
};
fs.writeFileSync('data/parking-policies.json', JSON.stringify(out, null, 1) + '\n');
console.log(JSON.stringify(out.counts));
