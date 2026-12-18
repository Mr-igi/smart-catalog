import { Meilisearch } from 'meilisearch';
import config from './config.js';

export const meili = new Meilisearch({
  host: config.meili.host,
  apiKey: config.meili.apiKey,
});

export const booksIndex = meili.index(config.meili.index);

// Podešavanja indeksa: po čemu se pretražuje, filtrira i sortira.
// Tolerancija na greške u kucanju (typo tolerance) je u Meilisearch-u uključena podrazumevano.
export const INDEX_SETTINGS = {
  searchableAttributes: ['title', 'subtitle', 'authors', 'subjects'],
  filterableAttributes: ['authors', 'first_publish_year', 'languages'],
  sortableAttributes: ['first_publish_year', 'title'],
  typoTolerance: {
    enabled: true,
    minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 },
  },
  faceting: { maxValuesPerFacet: 200 },
  pagination: { maxTotalHits: 10000 },
};

// Učitava knjige iz MySQL-a u oblik dokumenta za Meilisearch.
// Ako je prosleđen niz id-jeva, vraća samo te knjige.
export async function loadBookDocuments(pool, ids = null) {
  const where = ids ? 'WHERE b.id IN (?)' : '';
  const [rows] = await pool.query(
    `SELECT b.id, b.ol_key, b.title, b.subtitle, b.first_publish_year, b.number_of_pages,
            b.cover_id, b.isbn, b.languages, b.subjects,
            GROUP_CONCAT(a.name ORDER BY ba.position SEPARATOR '\\n') AS author_names
     FROM books b
     LEFT JOIN book_authors ba ON ba.book_id = b.id
     LEFT JOIN authors a ON a.id = ba.author_id
     ${where}
     GROUP BY b.id`,
    ids ? [ids] : []
  );

  return rows.map((r) => ({
    id: r.id,
    ol_key: r.ol_key,
    title: r.title,
    subtitle: r.subtitle,
    authors: r.author_names ? r.author_names.split('\n') : [],
    first_publish_year: r.first_publish_year,
    number_of_pages: r.number_of_pages,
    cover_id: r.cover_id,
    isbn: r.isbn,
    languages: parseJson(r.languages),
    subjects: parseJson(r.subjects),
  }));
}

function parseJson(value) {
  if (Array.isArray(value)) return value; // mysql2 već parsira JSON kolone
  try {
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}
