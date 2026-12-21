# Hemsidemall

Grundmall för föreningshemsidor, byggd med [Eleventy](https://www.11ty.dev/) (Nunjucks).
Innehållet redigeras i [Pages CMS](https://pagescms.org) och sajten publiceras på
[Cloudflare Pages](https://pages.cloudflare.com/). Designen kommer från BRF Glasbruksgatans hemsida.

## Kom igång lokalt

```bash
npm install
npm start        # utvecklingsserver på http://localhost:8080
npm run build    # bygger till _site/
npm test         # testar nyhetsinläsning och HTML-sanering
```

Kräver Node 20 eller senare (`.node-version` anger 22).

## Ny kund: checklista

1. Skapa ett privat repo per kund från den här mallen.
2. Fyll i `src/_data/site.json`: namn, beskrivning, **url** (används i canonical, sitemap och Open Graph), kontaktuppgifter och meny.
3. Byt färger i `:root` överst i `src/css/style.css`. `npm test` larmar om text får för låg kontrast mot bakgrunden (WCAG 4,5:1), så att Lighthouse-betyget för tillgänglighet håller.
4. Kör `npm run grafik` för att skapa favicon, ikon och delningsbild med kundens namn och färger (se nedan).
5. Fyll i startsidan (`src/_data/startsida.json`), sidorna i `src/sidor/` och integritetspolicyn.
6. Ta bort exempelnyheterna i `content/nyheter/`.
7. Koppla repot till Cloudflare Pages och Pages CMS (se nedan).

## Struktur

| Fil / mapp | Innehåll |
|---|---|
| `src/_data/site.json` | Föreningens namn, kontaktuppgifter, adress, meny (redigeras i Pages CMS) |
| `src/_data/startsida.json` | Texter och bilder på startsidan (redigeras i Pages CMS) |
| `content/nyheter/` | **Nyheterna**, en JSON-fil per nyhet. Varje nyhet får en egen sida på `/nyheter/<filnamn>/` |
| `src/sidor/*.md` | Vanliga sidor i Markdown. `om-oss.md` blir `/om-oss/` |
| `src/dokument.njk`, `src/_data/dokument.json` | Dokumentsidan och dess innehåll |
| `src/kontakt.njk` | Kontaktsidan med kontaktformulär, byggs från `site.json` |
| `src/sokindex.njk` | Blir `sokindex.json`, sökindexet för sökrutan |
| `src/_includes/layouts/` | `base.njk` (alla sidor) och `sida.njk` (undersidor) |
| `src/_includes/partials/seo.njk` | Title, meta description, canonical, Open Graph och JSON-LD |
| `src/sitemap.njk`, `src/robots.njk` | Blir `sitemap.xml` och `robots.txt` |
| `lib/nyheter.js` | Läser in, validerar och sorterar nyheterna |
| `lib/sanera.js` | Sanerar HTML från Pages CMS med DOMPurify |
| `src/js/main.js` | Meny, sökruta, kontaktformulär och animationer |
| `lib/bilder.js` | Läser bildernas mått så att alla `<img>` får `width`/`height` |
| `src/_headers` | HTTP-huvuden för Cloudflare Pages, bland annat CSP |
| `.pages.yml` | Inställningar för Pages CMS |

## Bilder

Alla bilder som ska kunna väljas eller bytas i Pages CMS måste ligga under `src/bilder/uploads/`
(nyhetsbilder i `src/bilder/uploads/nyheter/`). En bild utanför den mappen ger felet
"must be inside src/bilder/uploads" i CMS:et.

## Delningsbild och favicon

`npm run grafik` skapar tre filer utifrån namnet och färgerna i mallen:

- `src/favicon.svg`: flikikonen, initialerna på accentfärgen.
- `src/apple-touch-icon.png` (180 × 180): ikonen när någon sparar sidan på hemskärmen.
- `src/bilder/uploads/og-standard.png` (1200 × 630): bilden som visas när sidan delas, med namn och undertext.

Namnet tas från `shortName` (annars `name`) i `site.json`, undertexten från `tagline`,
och färgerna från `--primary-deep`, `--accent`, `--accent-light` och `--ink` i `:root`.
Kör skriptet igen när namn eller färger ändras, granska bilderna och committa dem.
Har kunden en egen logga eller ett foto kan de i stället ladda upp en bild och välja den
som "Standardbild vid delning" i Pages CMS.

## Nyheter

Pages CMS sparar varje nyhet som `content/nyheter/ÅÅÅÅ-MM-DD-rubrik.json`. Adressen tas från
filnamnet (utan datum), så den ändras inte om rubriken redigeras i efterhand.

Fält: `title`, `date`, `image`, `imageAlt`, `excerpt`, `body` (rich-text i formatet html) och `author`.
Bilder laddas upp till `src/bilder/uploads/nyheter/` och visas från `/bilder/uploads/nyheter/`.

All HTML från CMS:et saneras vid bygget med DOMPurify (via jsdom): skript, `style`, formulär,
iframes och händelseattribut tas bort, länkar tillåts bara till http(s), mailto, tel och interna adresser,
`<h1>` görs om till `<h2>` (en h1 per sida) och bilder får `loading="lazy"` och `width`/`height`.
Samma sanering används för Markdown-sidorna.

## Data från Pages CMS

Pages CMS tar bort tomma fält och kan ändra ordningen i JSON-filerna när det sparar. Mallen klarar det:
saknade fält behandlas som tomma. Mellanslag före och efter texter i `src/_data/*.json` tas bort vid bygget,
och radbrytningar i title och meta description slås ihop till en rad.

## SEO

- `lang="sv"` på alla sidor.
- Unik `<title>` och `meta description` per sida (front matter `title` och `description`; nyheter använder ingressen).
- En `<h1>` per sida, från layouten.
- Open Graph (`og:title`, `og:description`, `og:url`, `og:image`, `og:locale`, `og:site_name`), nyheter som `article`.
- `canonical`, `sitemap.xml` och `robots.txt` byggs från `site.url`.
- JSON-LD av typen `Organization` från `site.json` (tomma fält utelämnas).
- Bilder via `{% bild src, alt %}` får `width`, `height` och `loading="lazy"` (`{% bild src, alt, "", true %}` för bilden överst).
- 404-sidan har `noindex` och är inte med i sitemap.

## Dokument

Sidan `/dokument/` listar föreningens dokument (stadgar, årsredovisningar, blanketter …) grupperade per kategori.
Innehållet ligger i `src/_data/dokument.json` och redigeras i Pages CMS under **Dokument**.
Filerna laddas upp till `src/dokument/` och visas med filtyp och storlek, som räknas fram vid bygget.

Kategorierna finns på två ställen och ska vara samma: valen i `.pages.yml` (fältet `category`) och
ordningen på sidan i `kategorier` i `dokument.json`. Dokument med en kategori som inte finns i listan hamnar sist.
Ta bort `src/dokument/exempeldokument.pdf` och exempelraden när kunden har lagt in egna dokument.

## Karta

Startsidan och kontaktsidan visar en Google Maps-karta med föreningens adress, som på BRF Glasbruksgatans sida
(`src/_includes/partials/karta.njk`). Inställningar i `site.json` under `map`, eller i Pages CMS under
**Föreningens uppgifter → Karta**:

- `show`: `false` döljer kartan.
- `query`: vad kartan söker på. Tom = adressen. Föreningens namn ger ofta en snyggare markering om den finns i Google Maps.
- `zoom`: 14–18.

Kartan laddas direkt (med `loading="lazy"`, alltså när man scrollar fram till den). Google kan då sätta kakor
och se besökarens IP-adress, vilket står i integritetspolicyn. Tas kartan bort: ändra `frame-src` till `'none'`
i `src/_headers` och ta bort stycket om Google Maps i integritetspolicyn.

## Kontaktformulär

Formuläret på `/kontakt/` skickas till [Formspree](https://formspree.io), som mejlar meddelandet vidare.

1. Skapa ett formulär på formspree.io med kundens e-postadress som mottagare.
2. Klistra in formulärets adress (`https://formspree.io/f/…`) i `contactForm.endpoint` i `src/_data/site.json`,
   eller under **Föreningens uppgifter → Kontaktformulär** i Pages CMS.
3. Justera ämnesrad, mottagare och ärendelistan i samma objekt.

Så länge `endpoint` är tom visas ingen formulär, bara en ruta med föreningens e-postadress.
Formuläret har obligatoriskt samtycke (länk till integritetspolicyn), skräpskydd (fältet `_gotcha`) och
fungerar även utan JavaScript. En länk som `/kontakt/?arende=Förslag` väljer ärendet i förväg.

Formspree lagrar meddelandena i USA. Nämn det i kundens integritetspolicy och i personuppgiftsbiträdesavtalet.
Vill kunden inte ha formuläret: ta bort blocket `contact-form-block` i `src/kontakt.njk`.

## Sökruta

Sökknappen i sidhuvudet (eller tangenten `/`) öppnar en sökruta. Eleventy bygger ett sökindex,
`/sokindex.json`, med titel, beskrivning och text från alla sidor och nyheter (`src/sokindex.njk`).
Indexet hämtas först när någon öppnar sökrutan, och sökningen sker i webbläsaren.
Sidor med `noindex: true` är inte med. Utan JavaScript döljs sökknappen.

Vill kunden inte ha sök: ta bort knappen med `data-search` i `src/_includes/partials/header.njk`,
raden "Tryck / för att söka" i `footer.njk` och `src/sokindex.njk`.

## Säkerhet: CSP

`src/_headers` skickar en Content-Security-Policy (CSP) med varje sida. Den talar om för webbläsaren
vad sidan får ladda, så att ett inskmugglat skript inte körs. Mallen tillåter:

| Direktiv | Tillåter |
|---|---|
| `script-src` | Mallens egna skript och den enda inline-raden i `base.njk` (via sha256-hash) |
| `style-src` | Bara `css/style.css`. Inga `style="…"`-attribut i HTML |
| `img-src` | Egna bilder, `data:` och bilder över https |
| `connect-src`, `form-action` | Formspree (kontaktformuläret) |
| `frame-src` | Google Maps (kartan). Byt till `'none'` om kunden inte vill ha karta |

`npm test` kontrollerar att hashen stämmer med inline-raden och att inga mallar har `style`-attribut.

**Lägga till något externt hos en kund**, till exempel:
- YouTube: `https://www.youtube-nocookie.com` i `frame-src`.
- Statistik (t.ex. Plausible): adressen i både `script-src` och `connect-src`.

**Ändra inline-raden i base.njk:** räkna om hashen och byt värdet efter `sha256-` i `_headers`:
`printf %s "document.documentElement.classList.add('js')" | openssl dgst -sha256 -binary | base64`.
Testerna säger till om du glömmer.

Kontrollera efter publicering att webbläsarens konsol (F12) inte visar CSP-fel.

## Automatisk kontroll på GitHub

`.github/workflows/test.yml` kör `npm test`, bygger sajten och kontrollerar att de viktigaste
sidorna finns, vid varje push. Resultatet syns under fliken **Actions** i repot, och GitHub mejlar
om något blir rött. Filen följer med när ett kundrepo skapas från mallen och börjar köra vid
första pushen där, utan inställningar. Publiceringen sköts fortfarande av Cloudflare Pages.

## Publicera på Cloudflare Pages

Cloudflare-panelen → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**, välj kundens repo och ange:

| Inställning | Värde |
|---|---|
| Framework preset | Eleventy (eller None) |
| Build command | `npx @11ty/eleventy` |
| Build output directory | `_site` |
| Production branch | `main` |

Node-versionen läses från `.node-version`. Cloudflare visar `404.html` automatiskt för sidor som saknas.
Lägg sedan till kundens domän under **Custom domains**.

## Pages CMS

Logga in på [app.pagescms.org](https://app.pagescms.org) med GitHub och öppna repot. Kunden får redigera
**Nyheter**, **Sidor**, **Startsida** och **Föreningens uppgifter**. Varje sparning blir en commit på `main`,
och Cloudflare Pages bygger om sajten automatiskt.
