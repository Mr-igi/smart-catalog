// Uvoz knjiga iz Open Library Search API-ja u MySQL.
//
// Upotreba:
//   npm run import                         # podrazumevano 1200 knjiga
//   npm run import -- --limit=3000
//   npm run import -- --subjects=fantasy,history --limit=500
//
// Skripta je idempotentna: ponovno pokretanje ažurira postojeće knjige (po ol_key),
// ne pravi duplikate.
import pool from '../src/db.js';

const API_URL = 'https://openlibrary.org/search.json';
const PAGE_SIZE = 100;
const DELAY_MS = 1000; // pauza između zahteva, da ne opterećujemo Open Library
const FIELDS = [
  'key', 'title', 'subtitle', 'author_name', 'author_key', 'first_publish_year',
  'language', 'cover_i', 'isbn', 'number_of_pages_median', 'subject',
].join(',');

const DEFAULT_SUBJECTS = [
  'fantasy', 'science_fiction', 'mystery', 'romance', 'history', 'biography',
  'thriller', 'horror', 'poetry', 'philosophy', 'classics', 'adventure',
];

function parseArgs(argv) {
  const args = Object.fromEntries(
    argv
      .filter((a) => a.startsWith('--'))
      .map((a) => {
        const [k, v = 'true'] = a.slice(2).split('=');
        return [k, v];
      })
  );
  return {
    limit: Number(args.limit) || 1200,
    subjects: args.subjects ? args.subjects.split(',').map((s) => s.trim()) : DEFAULT_SUBJECTS,
  };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchPage(subject, page, attempt = 1) {
  const url = `${API_URL}?subject=${encodeURIComponent(subject)}&fields=${FIELDS}` +
    `&limit=${PAGE_SIZE}&page=${page}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SmartCatalog/1.0 (student project)' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    if (attempt >= 3) throw err;
    console.warn(`  Greška (${err.message}), ponovni pokušaj ${attempt + 1}/3...`);
    await sleep(2000 * attempt);
    return fetchPage(subject, page, attempt + 1);
  }
}

const truncate = (s, n) => (s && s.length > n ? s.slice(0, n) : s ?? null);

function mapDoc(doc) {
  if (!doc.key || !doc.title) return null;
  return {
    olKey: doc.key.replace('/works/', ''),
    title: truncate(doc.title, 500),
    subtitle: truncate(doc.subtitle, 500),
    year: Number.isInteger(doc.first_publish_year) ? doc.first_publish_year : null,
    pages: doc.number_of_pages_median ?? null,
    coverId: doc.cover_i ?? null,
    isbn: doc.isbn?.find((i) => i.length === 13) ?? doc.isbn?.[0] ?? null,
    languages: doc.language ?? [],
    subjects: (doc.subject ?? []).slice(0, 15),
    authors: (doc.author_key ?? [])
      .map((key, i) => ({ olKey: key, name: truncate(doc.author_name?.[i], 255) }))
      .filter((a) => a.name),
  };
}

async function saveBook(conn, book) {
  await conn.beginTransaction();
  try {
    const [result] = await conn.query(
      `INSERT INTO books (ol_key, title, subtitle, first_publish_year, number_of_pages,
                          cover_id, isbn, languages, subjects)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         id = LAST_INSERT_ID(id), title = VALUES(title), subtitle = VALUES(subtitle),
         first_publish_year = VALUES(first_publish_year), number_of_pages = VALUES(number_of_pages),
         cover_id = VALUES(cover_id), isbn = VALUES(isbn), languages = VALUES(languages),
         subjects = VALUES(subjects)`,
      [book.olKey, book.title, book.subtitle, book.year, book.pages, book.coverId, book.isbn,
        JSON.stringify(book.languages), JSON.stringify(book.subjects)]
    );
    const bookId = result.insertId;

    await conn.query('DELETE FROM book_authors WHERE book_id = ?', [bookId]);
    for (const [position, author] of book.authors.entries()) {
      const [a] = await conn.query(
        `INSERT INTO authors (ol_key, name) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE id = LAST_INSERT_ID(id), name = VALUES(name)`,
        [author.olKey, author.name]
      );
      await conn.query(
        'INSERT IGNORE INTO book_authors (book_id, author_id, position) VALUES (?, ?, ?)',
        [bookId, a.insertId, position]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  }
}

async function main() {
  const { limit, subjects } = parseArgs(process.argv.slice(2));
  const perSubject = Math.ceil(limit / subjects.length);
  const seen = new Set();
  const conn = await pool.getConnection();

  console.log(`Uvoz ${limit} knjiga iz Open Library (teme: ${subjects.join(', ')})`);

  try {
    for (const subject of subjects) {
      let imported = 0;
      for (let page = 1; imported < perSubject && seen.size < limit; page++) {
        const data = await fetchPage(subject, page);
        const docs = data.docs ?? [];
        if (docs.length === 0) break;

        for (const doc of docs) {
          if (imported >= perSubject || seen.size >= limit) break;
          const book = mapDoc(doc);
          if (!book || seen.has(book.olKey)) continue;
          await saveBook(conn, book);
          seen.add(book.olKey);
          imported++;
        }
        console.log(`  [${subject}] strana ${page}: ukupno uvezeno ${seen.size}/${limit}`);
        await sleep(DELAY_MS);
      }
      if (seen.size >= limit) break;
    }
  } finally {
    conn.release();
    await pool.end();
  }

  console.log(`Gotovo: uvezeno/ažurirano ${seen.size} knjiga.`);
}

main().catch((err) => {
  console.error('Uvoz nije uspeo:', err);
  process.exit(1);
});
