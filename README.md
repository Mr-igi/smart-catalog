# Smart Catalog – katalog knjiga sa pametnom pretragom

Katalog knjiga (hiljade zapisa) sa pretragom "kao na Google-u": radi i kad pogrešite slovo,
filtrira po više kriterijuma i vraća rezultate dok kucate.

**Stack:** Node.js (Express) + MySQL + React · **Pretraga:** Meilisearch (self-hosted) · **Podaci:** Open Library API

## Struktura projekta

```
backend/    Express API, skripte za migraciju, uvoz i indeksiranje
frontend/   React aplikacija (instant pretraga, filteri, detalji knjige)
```

## Pokretanje (bez Docker-a)

### 1. Potrebni programi

| Program | Verzija | Preuzimanje |
|---|---|---|
| Node.js | 18+ (preporuka 20 LTS) | https://nodejs.org |
| MySQL | 8.x (ili MariaDB 10.6+) | https://dev.mysql.com/downloads/installer/ |
| Meilisearch | 1.x | https://github.com/meilisearch/meilisearch/releases |

**Meilisearch** je jedan izvršni fajl. Preuzmite verziju za svoj OS sa GitHub releases
(npr. `meilisearch-windows-amd64.exe`, `meilisearch-macos-apple-silicon`, `meilisearch-linux-amd64`)
i pokrenite ga sa ključem:

```bash
./meilisearch --master-key=devMasterKey123456
```

Meilisearch tada radi na `http://127.0.0.1:7700`. (Na macOS-u može i `brew install meilisearch`.)

### 2. Baza

Napravite MySQL korisnika (ili koristite `root`):

```sql
CREATE USER 'catalog'@'localhost' IDENTIFIED BY 'catalog';
GRANT ALL ON smart_catalog.* TO 'catalog'@'localhost';
```

### 3. Backend

```bash
cd backend
npm install
cp .env.example .env      # po potrebi izmenite podatke za bazu i Meilisearch
npm run db:migrate        # kreira bazu i tabele
npm run dev               # API na http://localhost:3001
```

Provera: `http://localhost:3001/api/health` vraća `{"api":"ok","db":"ok","search":"ok"}`.

### 4. Uvoz podataka i indeksiranje

```bash
npm run import                 # uvozi ~1200 knjiga iz Open Library u MySQL (traje par minuta)
npm run import -- --limit=3000 # više knjiga
npm run index                  # šalje sve knjige iz MySQL-a u Meilisearch
npm run index -- --fresh       # briše indeks i pravi ga ispočetka
```

Uvoz je idempotentan – ponovno pokretanje ažurira postojeće knjige, ne pravi duplikate.

## API

| Metoda | Ruta | Opis |
|---|---|---|
| GET | `/api/health` | Status API-ja, baze i Meilisearch-a |
| GET | `/api/search` | Instant pretraga sa filterima (facets) |
| GET | `/api/books/:id` | Detalji knjige |

**Parametri za `/api/search`:**

| Parametar | Primer | Opis |
|---|---|---|
| `q` | `hary poter` | Tekst pretrage, otporan na greške u kucanju |
| `author` | `author=J. K. Rowling&author=Agatha Christie` | Filter po autoru (više vrednosti = ILI) |
| `year` | `year=1997` | Tačna godina izdanja (više vrednosti = ILI) |
| `yearFrom`, `yearTo` | `yearFrom=1900&yearTo=1950` | Opseg godina izdanja |
| `sort` | `year_desc` | `relevance` (podrazumevano), `year_desc`, `year_asc`, `title_asc` |
| `page`, `limit` | `page=2&limit=20` | Paginacija (limit max 100) |

Odgovor sadrži `hits`, `totalHits`, `totalPages`, `processingTimeMs`, `facets.authors` i
`facets.years` (broj rezultata po vrednosti filtera) i `yearRange` (min/max godina).

## Tok rada

Ne push-uje se direktno na `main`. Svaka celina se radi na posebnom branch-u
(`feature/...`, `fix/...`, `chore/...`, `docs/...`) i ulazi u `main` preko pull request-a
nakon što ga drugi član tima pregleda.

## Podela posla

| Deo | Ko | Šta sadrži | Status |
|---|---|---|---|
| 1 – Backend | Mr-igi | Postavka projekta, MySQL šema, uvoz iz Open Library, Meilisearch indeks, API za pretragu i detalje | ✅ |
| 2 – Frontend | kolega | React aplikacija: instant pretraga dok se kuca, filteri po autoru i godini (sa brojem rezultata), stranica sa detaljima knjige | ⏳ |
| Bonus | oba | Sinonimi i stop words za srpski, poređenje LIKE vs. Meilisearch, liste "Pročitano / Želim da pročitam", automatska sinhronizacija indeksa, filter po jeziku | ⏳ |
