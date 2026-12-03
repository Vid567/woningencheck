// Kleine SRU-client voor de officiële overheidscollecties (KOOP).
// - Officiële publicaties (Gemeenteblad e.d.): SRU 2.0 op repository.overheid.nl
// - Lokale regelgeving (CVDR): SRU 1.2 op zoekservice.overheid.nl (x-connection=cvdr)
// Bewust zonder XML-bibliotheek: de velden die we gebruiken zijn platte elementen.

export const OFFICIELE_PUBLICATIES = 'https://repository.overheid.nl/sru';
export const CVDR = 'https://zoekservice.overheid.nl/sru/Search';

const decode = s => s
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

/** Alle waarden van een element (met willekeurige namespace-prefix). */
export function all(xml, tag) {
  const re = new RegExp(`<(?:[\\w-]+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${tag}>`, 'g');
  const out = []; let m;
  while ((m = re.exec(xml))) out.push(decode(m[1]));
  return out;
}
export const first = (xml, tag) => all(xml, tag)[0] || '';
export function attr(xml, tag, name) {
  const m = new RegExp(`<(?:[\\w-]+:)?${tag}\\s[^>]*${name}="([^"]*)"`).exec(xml);
  return m ? decode(m[1]) : '';
}
export function records(xml) {
  return xml.split(/<(?:[\w-]+:)?record>/).slice(1).map(r => r.split(/<\/(?:[\w-]+:)?record>/)[0]);
}

async function get(url, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'woningencheck.nl-research/1.0 (+https://woningencheck.nl)' } });
      if (r.ok) return await r.text();
      if (r.status < 500 && r.status !== 429) throw new Error(`HTTP ${r.status} voor ${url}`);
    } catch (e) { if (i === tries - 1) throw e; }
    await new Promise(res => setTimeout(res, 1500 * (i + 1)));
  }
  throw new Error(`Geen antwoord van ${url}`);
}

/** Pagineert een SRU-zoekvraag en geeft de ruwe record-XML's terug. */
export async function search({ endpoint, query, pageSize = 1000, max = 20000 }) {
  const out = []; let start = 1, total = Infinity;
  while (start <= total && out.length < max) {
    const params = endpoint === CVDR
      ? `x-connection=cvdr&version=1.2&operation=searchRetrieve&maximumRecords=${pageSize}&startRecord=${start}&query=${encodeURIComponent(query)}`
      : `query=${encodeURIComponent(query)}&maximumRecords=${pageSize}&startRecord=${start}`;
    const xml = await get(`${endpoint}?${params}`);
    const diag = first(xml, 'message');
    if (diag && !records(xml).length) throw new Error(`SRU-fout: ${diag}`);
    total = Number(first(xml, 'numberOfRecords') || 0);
    const recs = records(xml);
    if (!recs.length) break;
    out.push(...recs);
    start += recs.length;
  }
  return { total: Number.isFinite(total) ? total : out.length, records: out };
}
