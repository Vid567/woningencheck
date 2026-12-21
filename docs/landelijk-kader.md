# Landelijk kader: kopen om te verhuren, kamerverhuur en splitsen

Gecontroleerd op 24 oktober 2026. Deze laag geldt in elke gemeente en wordt niet per gemeente herhaald in `data/regulations.json`. Gemeentelijke regels bouwen hierop voort.

## Opkoopbescherming (Huisvestingswet 2014, artikel 41 e.v.)

- Een gemeente *kan* in een huisvestingsverordening opkoopbescherming invoeren. Het is geen landelijke plicht: zonder gemeentelijke verordening geldt geen opkoopbescherming.
- Werking: een aangewezen bestaande koopwoning mag in de eerste **vier jaar** na inschrijving van de leveringsakte alleen met een verhuurvergunning worden verhuurd.
- De gemeente kiest zelf de wijken en de WOZ-grens. Veel gemeenten koppelen de grens aan de **NHG-kostengrens: € 470.000 in 2026** (bron: nhg.nl, opgeslagen als `nhg-cost-limit-2026` in `data/dynamic-parameters.json`). Andere gemeenten gebruiken een eigen, jaarlijks geïndexeerde grens.
- Wettelijke vergunningsgronden die de gemeente moet honoreren: verhuur aan bloed- of aanverwanten in de eerste of tweede graad; tijdelijke verhuur (maximaal twaalf maanden) door een eigenaar die er minstens twaalf maanden zelf heeft gewoond; een woning die onlosmakelijk deel is van een winkel-, kantoor- of bedrijfsruimte.
- Niet beschermd: woningen die bij overdracht al langer dan zes maanden verhuurd waren, en (sinds 2024) nieuwbouw.

## Omzetting naar kamers en woningvorming (Huisvestingswet 2014, artikel 21)

- Een gemeente *kan* een vergunningplicht instellen voor het omzetten van een zelfstandige woning naar onzelfstandige woonruimte (kamers) en voor woningvorming (één woning verbouwen tot meerdere zelfstandige woningen).
- Sinds de Omgevingswet (1 januari 2024) regelen veel gemeenten kamerverhuur en woningsplitsing (ook) via het **omgevingsplan**: dan is een omgevingsvergunning voor afwijken van het omgevingsplan nodig. Sommige gemeenten hebben beide routes.
- Bouwtechnische eisen (geluid, brandveiligheid, maten) volgen uit het Besluit bouwwerken leefomgeving. Bij vijf of meer kamers is vrijwel overal een melding brandveilig gebruik nodig.

## Splitsing in appartementsrechten (Huisvestingswet 2014, artikel 22)

- Een gemeente *kan* een splitsingsvergunning verplicht stellen voor het juridisch splitsen van woongebouwen in appartementsrechten. Gemeenten verschillen sterk in ouderdomsgrens (bijvoorbeeld 15 of 25 jaar), huurgrens en gebied.

## Wet goed verhuurderschap (sinds 1 juli 2023)

- Geldt voor alle verhuurders: basisnormen voor huurcontract, discriminatieverbod, borg, servicekosten en informatieplicht.
- Gemeenten *kunnen* in aangewezen gebieden een **verhuurvergunning** verplicht stellen (bijvoorbeeld Arnhem). Voor verhuur aan arbeidsmigranten mag die vergunningplicht in de hele gemeente gelden.
- Bron: https://wetten.overheid.nl/BWBR0048028

## Wet versterking regie volkshuisvesting (in werking 1 juli 2026)

- Gemeenten moeten **uiterlijk 1 januari 2028** een huisvestingsverordening met urgentieregeling hebben. Daardoor komen er de komende jaren veel nieuwe of gewijzigde verordeningen: extra reden voor periodieke hercontrole.
- Het bijbehorende besluit treedt naar verwachting op 1 januari 2027 in werking.
- De wet zelf wijzigt de regels voor opkoopbescherming, omzetting en splitsing niet direct.
- Bron: https://rijksoverheid.nl/actueel/nieuws/2026/06/23/wet-versterking-regie-volkshuisvesting-van-kracht-vanaf-1-juli en https://vng.nl/nieuws/wet-versterking-regie-volkshuisvesting-per-1-juli-van-kracht

## Voorgenomen wijziging opkoopbescherming (beleid, nog geen wet)

Gecontroleerd op 21 december 2026 (ongewijzigd: opening van de consultatie niet gevonden; de pagina internetconsultatie.nl/opkoopbescherming is niet automatisch leesbaar).

- Op 15 oktober 2026 heeft de minister aangekondigd dat de opkoopbescherming gericht wordt op **leefbaarheid in wijken**. Gemeenten moeten dan per wijk onderbouwen waarom het nodig is.
- Voorstel: alleen woningen met een WOZ-waarde **tot het gemeentelijk gemiddelde**.
- Aanleiding: de evaluatie van de regeling (ingevoerd in 2022, gebruikt door ongeveer 70 gemeenten). Die toont vooral waarde voor leefbaarheid, minder voor de kansen van starters.
- Status: een wetsvoorstel gaat **eind 2026 in consultatie**. Er is nog geen ingangsdatum en geen overgangsrecht bekend. Bestaande gemeentelijke regelingen blijven tot die tijd gelden.
- Bron: https://www.rijksoverheid.nl/actueel/nieuws/2026/10/15/opkoopbescherming-wordt-gericht-op-leefbaarheid-in-wijken

## Landelijke grenzen 2027

Gecontroleerd op 18 november 2026.

- **NHG-grens 2027: € 500.000** (2026: € 470.000); met energiebesparende voorzieningen € 530.000. Geldt voor hypotheken met een bindend aanbod vanaf 1 januari 2027. Raakt alle gemeenten die hun opkoopgrens aan de NHG-grens koppelen (onder meer Breda, Delft, Deventer, Dordrecht, Hengelo, Hilversum, Leiden, Almere, Alblasserdam). Vastgelegd als komende parameter `nhg-cost-limit-2027` in `data/dynamic-parameters.json`; de vervolgvragen noemen nog de grens 2026 en moeten per 1 januari worden bijgewerkt.
  Bron: https://www.nhg.nl/nhg-actueel/nhg-grens-in-2027-naar-500000-euro en https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/huis-kopen/maximaal-bedrag-hypotheek-ngh
- **Betaalbaarheidsgrens koopwoningen 2027: € 435.000** (2026: € 420.000). Raakt onder meer Tilburg (opkoopgrens = betaalbaarheidsgrens) en Land van Cuijk (splitsen alleen boven de betaalbaarheidsgrens).
  Bron: https://www.volkshuisvestingnederland.nl/onderwerpen/aanpak-woningnood/wet-versterking-regie-volkshuisvesting/veelgestelde-vragen

## Gemeentelijke herindelingen

Gecontroleerd op 21 december 2026.

- **Hilversum + Wijdemeren (beoogd 1 januari 2027).** Wet van 8 juli 2026, Stb. 2026, 208 (wetsvoorstel 36865, Eerste Kamer 7 juli 2026). Wijdemeren wordt opgeheven en bij Hilversum gevoegd (lichte samenvoeging, naam blijft Hilversum). Inwerkingtredingsbesluit van 31 augustus 2026, Stb. 2026, 257 (uitgegeven 10 september 2026; de wet geldt vanaf 11 september 2026), met 1 januari 2027 als beoogde herindelingsdatum. Herindelingsverkiezing 18 november 2026 (Provinciaal blad 2026, 14261).
  - Voortgelden van verordeningen: volgens de Hilversumse "Programmering harmonisatie voorschriften en beleid" (10-6-2025) moeten de voorschriften van Wijdemeren uiterlijk 1 januari 2029 zijn bekrachtigd of aangepast, anders vervallen ze van rechtswege. De gemeente bevestigt dat de huidige regels blijven gelden tot er een besluit is genomen, en dat er twee jaar is voor harmonisatie.
  - Loket: het gemeentehuis van Wijdemeren sluit op 24 december 2026; vanaf 4 januari 2027 Stadskantoor Hilversum, Oude Enghweg 23.
  - Let op: De wettekst (Wet arhi art. 28) zelf is nog niet gelezen.
  - Gevolg voor de database: Wijdemeren heeft geen regels in de database; de opkoopbescherming van Hilversum geldt alleen in Centrum, Oost en Zuid. GM-code na herindeling en de CBS-indeling 2027 zijn nog niet bevestigd; `data/municipalities-2027.json` pas na publicatie door CBS.
  - Bronnen: https://www.eerstekamer.nl/wetsvoorstel/36865_herindeling_gemeenten, https://zoek.officielebekendmakingen.nl/stb-2026-208.odt, https://www.wetgevingskalender.nl/media/documenten/pdf/stb-2026-257.pdf, https://wijdemeren.hilversum.nl/actueel/3294835.aspx, https://www.wijdemeren.nl/nl/Nieuws/2026/Oktober/sluiting-gemeentehuis.html, https://zoek.officielebekendmakingen.nl/prb-2026-14261.pdf, https://hilversum.bestuurlijkeinformatie.nl/Document/View/a3d422e7-b1ca-4602-af8f-d36a05803e8a
- **Best + Oirschot (beoogd 1 januari 2028).** Wetsvoorstel Kamerstuk 37 056 ("Samenvoeging van de gemeenten Best en Oirschot"): nieuwe gemeente "Best-Oirschot", beide gemeenten opgeheven. Nog niet aangenomen; niets in de data. De Tweede Kamer bereidt de behandeling voor; reageren kan tot en met 8 januari 2027 (https://www.gemeentebest.nl/nieuws/2026/12/15/tweede-kamer-biedt-mogelijkheid-om-te-reageren-op-samenvoeging-best-en-oirschot).
  - Bronnen: https://www.rijksoverheid.nl/actueel/nieuws/2026/09/25/wetsvoorstel-herindeling-best-en-oirschot-naar-de-raad-van-state, https://zoek.officielebekendmakingen.nl/kst-1279192.pdf

## Gevolg voor de database

- Een gemeente zonder gemeentelijke regel is niet "vrij van regels": het landelijke kader, het omgevingsplan en de bouwregels blijven gelden.
- "Geen regeling gevonden" wordt alleen vastgelegd met de gecontroleerde bron (`researchedPermitTypes` in `data/research-status.json`).
