# Smart Catalog – katalog knjiga sa pametnom pretragom

Katalog knjiga (hiljade zapisa) sa pretragom "kao na Google-u": radi i kad pogrešite slovo,
filtrira po više kriterijuma i vraća rezultate dok kucate.

**Stack:** Node.js (Express) + MySQL + React · **Pretraga:** Meilisearch (self-hosted) · **Podaci:** Open Library API

> Detaljno uputstvo za pokretanje biće dopunjeno kroz pull request-ove.

## Tok rada

Ne push-uje se direktno na `main`. Svaka celina se radi na posebnom branch-u
(`feature/...`, `fix/...`, `chore/...`, `docs/...`) i ulazi u `main` preko pull request-a
nakon što ga drugi član tima pregleda.
