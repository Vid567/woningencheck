#!/usr/bin/env python3
"""Woningen die in bestaande panden zijn ontstaan, afgeleid uit de volledige BAG-historie (LV BAG 2.0 extract).

Gebeurtenissen (vanaf 2015, alleen gerealiseerde voorkomens: status 'in gebruik' of 'buiten gebruik', geen inactieve correcties):
  functiewijziging  bestaand verblijfsobject krijgt woonfunctie (eerder alleen een andere functie, bijv. kantoor of winkel)
  transformatie     nieuw woon-verblijfsobject in een bestaand pand waarin eerder een niet-woonfunctie zat
  splitsing         nieuw woon-verblijfsobject in een bestaand pand dat al alleen woningen had (splitsing / extra woning)
Een pand telt als 'bestaand' als het eerste gerealiseerde verblijfsobject minstens 365 dagen eerder in gebruik was
en het oorspronkelijk bouwjaar van het pand minstens 2 jaar voor de nieuwe woning ligt (sluit gefaseerde nieuwbouw uit).
Dit volgt de CBS-definitie van woningtransformatie zo dicht mogelijk, maar blijft een afleiding uit registratiedata.

Gebruik: transformaties.py <lvbag-extract-nl.zip> <uitvoermap>
"""
import sys, os, io, re, json, zipfile, subprocess, tempfile, datetime as dt, collections
from lxml import etree

EXTRACT, OUT = sys.argv[1], sys.argv[2]
SINCE = os.environ.get('SINCE', '2015-01-01')
WORK = tempfile.mkdtemp(prefix='bag-', dir=os.environ.get('WORKDIR', '.'))
REAL = {'Verblijfsobject in gebruik', 'Verblijfsobject in gebruik (niet ingemeten)', 'Verblijfsobject buiten gebruik'}
outer = zipfile.ZipFile(EXTRACT)
print('inhoud extract:', [n for n in outer.namelist()][:40], flush=True)

def inner(prefix):
    names = [n for n in outer.namelist() if re.search(prefix, os.path.basename(n), re.I) and n.lower().endswith('.zip')]
    if not names: raise SystemExit(f'geen deelbestand voor {prefix}')
    path = os.path.join(WORK, os.path.basename(names[0]))
    if not os.path.exists(path):
        with outer.open(names[0]) as src, open(path, 'wb') as dst:
            while (b := src.read(1 << 24)): dst.write(b)
    return zipfile.ZipFile(path), path

def local(el): return etree.QName(el).localname
def child(el, name):
    for c in el:
        if local(c) == name: return c
    return None
def text(el, name):
    c = child(el, name); return (c.text or '').strip() if c is not None and c.text else ''
def texts(el, name): return [(c.text or '').strip() for c in el if local(c) == name and c.text]
def ref(el, name):
    c = child(el, name)
    if c is None: return ''
    for r in c: return (r.text or '').strip()
    return ''
def voorkomen(el):
    v = child(el, 'voorkomen'); v = v[0] if v is not None and len(v) else None
    if v is None: return {}
    return {local(c): (c.text or '').strip() for c in v}

def objects(prefix, tag):
    z, path = inner(prefix)
    files = [n for n in z.namelist() if n.lower().endswith('.xml')]
    print(f'{prefix}: {len(files)} xml-bestanden', flush=True)
    for n in files:
        with z.open(n) as f:
            for _, el in etree.iterparse(f, events=('end',), tag=f'{{*}}{tag}', huge_tree=True):
                yield el
                el.clear()
                while el.getprevious() is not None: del el.getparent()[0]
    z.close(); os.remove(path)

# 1. alle verblijfsobject-voorkomens naar TSV
vbo_tsv = os.path.join(WORK, 'vbo.tsv'); count = 0
with open(vbo_tsv, 'w') as out:
    for el in objects(r'VBO', 'Verblijfsobject'):
        v = voorkomen(el)
        if v.get('tijdstipInactief'): continue
        st = text(el, 'status')
        if st not in REAL: continue
        begin = v.get('beginGeldigheid', '')[:10]
        doelen = ','.join(sorted(texts(el, 'gebruiksdoel')))
        out.write('\t'.join([text(el, 'identificatie'), begin, doelen, ref(el, 'maaktDeelUitVan'), ref(el, 'heeftAlsHoofdadres'),
                             text(el, 'documentnummer'), text(el, 'documentdatum')[:10], text(el, 'geconstateerd')]) + '\n')
        count += 1
        if count % 2_000_000 == 0: print('vbo-voorkomens', count, flush=True)
print('vbo-voorkomens totaal', count, flush=True)
subprocess.run(['sort', '-t', '\t', '-k1,1', '-k2,2', '-S', '2G', '-o', vbo_tsv, vbo_tsv], check=True, env={**os.environ, 'LC_ALL': 'C'})

# 2. per verblijfsobject samenvatten
pv_tsv = os.path.join(WORK, 'pand_vbo.tsv')
def flush(rows, out):
    if not rows: return
    first = rows[0]; woon = [r for r in rows if 'woonfunctie' in r[2].split(',')]
    fw, former, fwdoc = '0', '', ('', '')
    if woon:
        fwrow = woon[0]
        before = [r for r in rows if r[1] < fwrow[1] and 'woonfunctie' not in r[2].split(',')]
        if before: fw, former = '1', before[-1][2]
        fwdoc = (fwrow[5], fwrow[6])
    out.write('\t'.join([first[3], first[1], first[2], first[0], woon[0][1] if woon else '', fw, former, first[4] or rows[-1][4],
                         fwdoc[0], fwdoc[1], woon[0][7] if woon else '']) + '\n')
with open(vbo_tsv) as f, open(pv_tsv, 'w') as out:
    cur, rows = None, []
    for line in f:
        p = line.rstrip('\n').split('\t')
        if p[0] != cur: flush(rows, out); cur, rows = p[0], []
        rows.append(p)
    flush(rows, out)
os.remove(vbo_tsv)
subprocess.run(['sort', '-t', '\t', '-k1,1', '-k2,2', '-S', '2G', '-o', pv_tsv, pv_tsv], check=True, env={**os.environ, 'LC_ALL': 'C'})

# 3. per pand gebeurtenissen bepalen
def days(a, b):
    try: return (dt.date.fromisoformat(b) - dt.date.fromisoformat(a)).days
    except ValueError: return 0
events = []  # (pand, type, maand, vboid, num, voorheen, doc, docdatum, geconstateerd)
def pand_events(group):
    if not group or not group[0][0]: return
    pmin = min(g[1] for g in group if g[1])
    for g in group:
        pand, first, doelen0, vid, fwoon, fw, former, num, doc, docd, gec = g
        if not fwoon or fwoon < SINCE: continue
        if fw == '1':
            events.append((pand, 'functiewijziging', fwoon[:7], vid, num, former, doc, docd, gec)); continue
        if fwoon != first or days(pmin, first) < 365: continue
        pre = [x for x in group if x[1] and days(x[1], first) > 30]
        if not pre: continue
        nonwoon = sorted({d for x in pre for d in x[2].split(',') if d and d not in ('woonfunctie', 'overige gebruiksfunctie')})  # bergingen/garages tellen niet als andere functie
        events.append((pand, 'transformatie' if nonwoon else 'splitsing', fwoon[:7], vid, num, ','.join(nonwoon), doc, docd, gec))
with open(pv_tsv) as f:
    cur, group = None, []
    for line in f:
        p = line.rstrip('\n').split('\t')
        if p[0] != cur: pand_events(group); cur, group = p[0], []
        group.append(p)
    pand_events(group)
os.remove(pv_tsv)
need_pnd = {e[0] for e in events if e[1] != 'functiewijziging'}
bouwjaar = {}
for el in objects(r'PND', 'Pand'):
    i = text(el, 'identificatie')
    if i in need_pnd:
        v = voorkomen(el)
        if not v.get('tijdstipInactief'):
            b = text(el, 'oorspronkelijkBouwjaar')
            if b.isdigit(): bouwjaar[i] = int(b)
before = len(events)
events = [e for e in events if e[1] == 'functiewijziging' or (e[0] in bouwjaar and bouwjaar[e[0]] <= int(e[2][:4]) - 2)]
print('nieuwbouw-uitsluiting via bouwjaar:', before, '->', len(events), flush=True)
print('woningen in gebeurtenissen', len(events), collections.Counter(e[1] for e in events), flush=True)

# 4. adressen erbij
need_num = {e[4] for e in events if e[4]}
num = {}
for el in objects(r'NUM', 'Nummeraanduiding'):
    i = text(el, 'identificatie')
    if i not in need_num: continue
    v = voorkomen(el)
    if v.get('tijdstipInactief'): continue
    if i in num and num[i]['begin'] > v.get('beginGeldigheid', ''): continue
    num[i] = {'begin': v.get('beginGeldigheid', ''), 'pc': text(el, 'postcode'), 'nr': text(el, 'huisnummer'),
              'l': text(el, 'huisletter'), 't': text(el, 'huisnummertoevoeging'), 'opr': ref(el, 'ligtAan')}
need_opr = {n['opr'] for n in num.values()}
opr = {}
for el in objects(r'OPR', 'OpenbareRuimte'):
    i = text(el, 'identificatie')
    if i not in need_opr: continue
    v = voorkomen(el)
    if v.get('tijdstipInactief'): continue
    if i in opr and opr[i]['begin'] > v.get('beginGeldigheid', ''): continue
    opr[i] = {'begin': v.get('beginGeldigheid', ''), 'naam': text(el, 'naam'), 'wpl': ref(el, 'ligtIn')}
need_wpl = {o['wpl'] for o in opr.values()}
wpl = {}
for el in objects(r'WPL', 'Woonplaats'):
    i = text(el, 'identificatie')
    if i in need_wpl:
        v = voorkomen(el)
        if not v.get('tijdstipInactief') and (i not in wpl or wpl[i][0] <= v.get('beginGeldigheid', '')): wpl[i] = (v.get('beginGeldigheid', ''), text(el, 'naam'))

# woonplaats -> gemeente (GEM-WPL-RELATIE), actuele relatie
wpl_gem = {}
try:
    z, path = inner(r'GEM-WPL')
    for n in [n for n in z.namelist() if n.lower().endswith('.xml')]:
        with z.open(n) as f:
            for _, el in etree.iterparse(f, events=('end',), tag='{*}GemeenteWoonplaatsRelatie', huge_tree=True):
                vals = {}
                for d in el.iter():
                    ln = local(d); par = local(d.getparent()) if d.getparent() is not None else ''
                    if ln == 'identificatie': vals[par] = (d.text or '').strip()
                    if ln in ('einddatumTijdvakGeldigheid', 'eindGeldigheid') and d.text: vals['eind'] = d.text
                    if ln == 'status' and d.text: vals['status'] = d.text
                g = vals.get('gerelateerdeGemeente'); w = vals.get('gerelateerdeWoonplaats')
                if g and w and not vals.get('eind'): wpl_gem[w] = 'GM' + g.zfill(4)
                el.clear()
    z.close(); os.remove(path)
except SystemExit as e:
    print('GEM-WPL niet gevonden:', e, flush=True)
print('woonplaatsen met gemeente', len(wpl_gem), flush=True)

# 5. groeperen per pand + type + maand en wegschrijven per PC4 en per gemeente
groups = collections.OrderedDict()
for pand, typ, maand, vid, n_id, former, doc, docd, gec in events:
    a = num.get(n_id)
    if not a or not a['pc']: continue
    o = opr.get(a['opr'], {}); w = wpl.get(o.get('wpl', ''), ('', ''))[1]
    key = (pand, typ, maand)
    g = groups.setdefault(key, {'d': maand, 't': typ, 'n': 0, 'v': set(), 'p': pand, 'adr': [], 'pc': a['pc'], 'wp': w,
                                 'gm': wpl_gem.get(o.get('wpl', ''), ''), 'doc': '', 'docd': '', 'gec': False})
    g['n'] += 1
    g['v'].update(x for x in former.split(',') if x)
    g['adr'].append((o.get('naam', ''), int(a['nr'] or 0), a['l'] + (('-' + a['t']) if a['t'] else '')))
    if doc and not g['doc']: g['doc'], g['docd'] = doc, docd
    g['gec'] = g['gec'] or gec == 'J'

pc4 = collections.defaultdict(list); gem = collections.defaultdict(lambda: collections.defaultdict(lambda: collections.Counter()))
for g in groups.values():
    adr = sorted(g['adr'], key=lambda x: (x[0], x[1], x[2]))
    first, last = adr[0], adr[-1]
    label = f"{first[0]} {first[1]}{first[2]}" + (f" t/m {last[1]}{last[2]}" if len(adr) > 1 and (last[1], last[2]) != (first[1], first[2]) else '')
    rec = {'d': g['d'], 't': g['t'], 'n': g['n'], 'v': sorted(g['v']), 'a': label.strip(), 'pc': g['pc'], 'wp': g['wp'], 'p': g['p']}
    if g['doc']: rec['doc'] = g['doc']; rec['docd'] = g['docd']
    if g['gec']: rec['gec'] = True
    pc4[g['pc'][:4]].append(rec)
    if g['gm']: gem[g['gm']][g['d'][:4]][g['t']] += g['n']

os.makedirs(os.path.join(OUT, 'pc4'), exist_ok=True)
for f in os.listdir(os.path.join(OUT, 'pc4')): os.remove(os.path.join(OUT, 'pc4', f))
peildatum = os.environ.get('PEILDATUM') or dt.date.today().isoformat()
for k, recs in pc4.items():
    recs.sort(key=lambda r: (r['d'], r['n']), reverse=True)
    tot = collections.Counter()
    for r in recs: tot[r['t']] += r['n']
    with open(os.path.join(OUT, 'pc4', f'{k}.json'), 'w') as f:
        json.dump({'pc4': k, 'peildatum': peildatum, 'sinds': SINCE[:4], 'totaal': tot, 'gebeurtenissen': recs}, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT, 'pc4-index.json'), 'w') as f:
    json.dump(sorted(pc4.keys()), f, separators=(',', ':'))
with open(os.path.join(OUT, 'gemeenten.json'), 'w') as f:
    json.dump({'peildatum': peildatum, 'sinds': SINCE[:4], 'bron': 'BAG-extract (Kadaster, via PDOK), afgeleid door scripts/bag/transformaties.py',
               'gemeenten': {g: {j: dict(c) for j, c in sorted(y.items())} for g, y in sorted(gem.items())}}, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT, 'meta.json'), 'w') as f:
    json.dump({'peildatum': peildatum, 'sinds': SINCE, 'pc4Bestanden': len(pc4), 'gebeurtenissen': len(groups),
               'woningen': dict(collections.Counter({t: 0 for t in []})), 'perType': dict(collections.Counter(e[1] for e in events)),
               'methode': __doc__}, f, ensure_ascii=False, indent=1)
print('klaar:', len(pc4), 'pc4-bestanden,', len(groups), 'gebeurtenissen', flush=True)
