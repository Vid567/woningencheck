// Bouwt data/municipal-websites.json: per gemeente de officiële website uit het
// bronregister (Register van Overheidsorganisaties, live gecontroleerd).
import fs from 'node:fs';
const reg=JSON.parse(fs.readFileSync('data/source-registry/bronregister-342.json','utf8'));
const munis=JSON.parse(fs.readFileSync('data/municipalities-2026.json','utf8')).municipalities;
const out={};
for(const r of reg.records){
  const sites=(r.sources||[]).filter(x=>x.sourceClass==='municipal-site'&&x.official&&/^https?:\/\//.test(x.url||''));
  const live=sites.find(x=>x.liveCheck?.reachable===true);
  // Voorkeur: live bereikbare ROO-website. Anders: de hoofdpagina (origin) van een officiële gemeentepagina uit het register.
  const s=live||sites[0];
  if(!s)continue;
  const url=live?(s.liveCheck?.finalUrl||s.url):new URL(s.url).origin+'/';
  out[r.municipalityCode]={url,checkedAt:live?(s.liveCheck?.checkedAt||null):null,basis:live?'live-check':'origin-van-officiele-gemeentepagina'};
}
const missing=munis.filter(m=>!out[m.code]).map(m=>m.name);
fs.writeFileSync('data/municipal-websites.json',JSON.stringify({schemaVersion:'1.0.0',generatedFrom:'data/source-registry/bronregister-342.json',source:'Register van Overheidsorganisaties (organisaties.overheid.nl)',count:Object.keys(out).length,websites:out},null,1)+'\n');
console.log('websites',Object.keys(out).length,'ontbrekend',missing);
