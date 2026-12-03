// Wekelijkse signalering: nieuwe gemeentelijke regelgeving en besluiten in het Gemeenteblad
// (Officiële Bekendmakingen) over de onderwerpen van Woningencheck.nl, voor alle gemeenten.
// Individuele vergunningbesluiten (aanvragen/beschikkingen) worden uitgefilterd.
// Uitvoer: data/decision-watch/<datum>.json en data/decision-watch/latest.json.
// De weekronde (skill woningencheck-weekupdate) gebruikt dit als startlijst; niets wordt automatisch gepubliceerd.
import fs from 'node:fs';
import { search, first, all, attr, OFFICIELE_PUBLICATIES } from './lib/sru.mjs';

const today = process.env.PEILDATUM || new Date().toISOString().slice(0, 10);
const days = Number(process.env.LOOKBACK_DAYS || 8);
const since = new Date(Date.parse(today) - days * 864e5).toISOString().slice(0, 10);

const TOPICS = {
  'huisvesting': 'huisvestingsverordening huisvestingswet woonruimteverdeling',
  'opkoopbescherming': 'opkoopbescherming opkoopverbod',
  'kamerverhuur': 'kamerverhuur kamerbewoning omzetting omzettingsvergunning onzelfstandige',
  'splitsen': 'splitsen splitsing woningsplitsing woningvorming',
  'vakantieverhuur': 'vakantieverhuur toeristische',
  'leges': 'legesverordening',
  'parkeren': 'parkeernormen parkeernorm parkeerbeleid parkeernota uitweg uitwegen uitrit uitritten inrit inritten',
  'herindeling': 'herindeling samenvoeging'
};
const INDIVIDUAL = /^beschikkingen/i;

const munis = JSON.parse(fs.readFileSync('data/municipalities-2026.json', 'utf8')).municipalities;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
const byName = new Map(munis.map(m => [norm(m.name), m]));

const signals = new Map();
for (const [topic, words] of Object.entries(TOPICS)) {
  const query = `c.product-area==officielepublicaties and dt.modified>=${since} and dt.title any "${words}"`;
  const { records } = await search({ endpoint: OFFICIELE_PUBLICATIES, query, pageSize: 500, max: 3000 });
  for (const r of records) {
    const types = all(r, 'type');
    if (types.some(t => INDIVIDUAL.test(t))) continue;
    const id = first(r, 'identifier');
    const creator = first(r, 'creator');
    const m = byName.get(norm(creator));
    if (!m) continue; // alleen huidige gemeenten
    const prev = signals.get(id);
    if (prev) { if (!prev.topics.includes(topic)) prev.topics.push(topic); continue; }
    signals.set(id, {
      id, date: first(r, 'date') || first(r, 'modified'), municipalityCode: m?.code || null, municipalityName: m?.name || creator,
      title: first(r, 'title'), types, topics: [topic],
      url: attr(r, 'hasVersion', 'resourceIdentifier') || `https://zoek.officielebekendmakingen.nl/${id}.html`
    });
  }
}
const list = [...signals.values()].sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.municipalityName.localeCompare(b.municipalityName));
const out = { schemaVersion: '1.0.0', peildatum: today, since, source: 'Officiële Bekendmakingen via SRU repository.overheid.nl', count: list.length, signals: list };
fs.mkdirSync('data/decision-watch', { recursive: true });
fs.writeFileSync(`data/decision-watch/${today}.json`, JSON.stringify(out, null, 1) + '\n');
fs.writeFileSync('data/decision-watch/latest.json', JSON.stringify(out, null, 1) + '\n');
console.log(`${list.length} signalen sinds ${since}`);
for (const s of list.slice(0, 40)) console.log(`${s.date} | ${s.municipalityName} | ${s.topics.join(',')} | ${s.title.slice(0, 100)}`);
