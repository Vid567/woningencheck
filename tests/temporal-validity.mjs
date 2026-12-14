// Geldigheid in de tijd: vervallen regels worden niet meer als geldend beoordeeld, toekomstige krijgen een melding.
import assert from "node:assert/strict";
import fs from "node:fs";
import {temporalState,localDate} from "../assets/applicability.js";
const r=(from,until)=>({temporal:{validFrom:from,validUntil:until}});
assert.equal(temporalState(r("2023-01-01","2026-12-31"),"2026-12-31").state,"current","laatste geldige dag telt nog mee");
assert.equal(temporalState(r("2023-01-01","2026-12-31"),"2027-01-01").state,"expired");
assert.equal(temporalState(r("2027-01-01","2030-12-31"),"2026-12-14").state,"future");
assert.equal(temporalState(r("2027-01-01","2030-12-31"),"2027-01-01").state,"current");
assert.equal(temporalState(r(null,null),"2026-12-14").state,"current","zonder data altijd geldend");
assert.equal(temporalState({effectiveDate:"2024-01-01",endDate:"2025-06-30"},"2026-01-01").state,"expired","valt terug op effectiveDate/endDate");
assert.equal(temporalState(r("2023-01-01","2026-12-31"),"2026-12-14").daysLeft,17);
assert.equal(localDate(new Date("2026-12-31T23:30:00Z")),"2027-01-01","datum in Nederlandse tijd");
const regs=JSON.parse(fs.readFileSync("data/regulations.json","utf8")).records;
for(const x of regs){const t=temporalState(x,"2026-12-14");assert.ok(["current","future","expired"].includes(t.state),x.id);if(t.from&&t.until)assert.ok(t.from<=t.until,`${x.id}: validFrom na validUntil`)}
const app=fs.readFileSync("assets/app.js","utf8");
assert.match(app,/temporalState\(x\)\.state!=="expired"/,"render filtert vervallen regels");
assert.match(app,/function expiredSection/,"vervallen regels worden apart getoond");
console.log("PASS temporal validity: vervallen, toekomstige en lopende regels; Nederlandse datum; alle regels hebben een consistente periode");
