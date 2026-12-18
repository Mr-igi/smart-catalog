import { Router } from 'express';
import pool from '../db.js';
import { booksIndex } from '../meili.js';

const router = Router();

const toArray = (v) => (v === undefined ? [] : Array.isArray(v) ? v : [v]);
const toInt = (v) => {
  const n = Number.parseInt(v, 10);
  return Number.isNaN(n) ? null : n;
};
// Escape navodnika za Meilisearch filter izraze
const quote = (s) => `"${String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const SORTS = {
  relevance: undefined,
  year_desc: ['first_publish_year:desc'],
  year_asc: ['first_publish_year:asc'],
  title_asc: ['title:asc'],
};

/**
 * GET /api/search
 *   q         tekst pretrage (otporno na greške u kucanju)
 *   author    filter po autoru, može više puta: ?author=A&author=B (OR)
 *   yearFrom  godina izdanja od (uključivo)
 *   yearTo    godina izdanja do (uključivo)
 *   year      tačna godina, može više puta (OR)
 *   sort      relevance | year_desc | year_asc | title_asc
 *   page      broj strane (od 1), limit – broj rezultata po strani (max 100)
 */
router.get('/search', async (req, res, next) => {
  try {
    const q = String(req.query.q ?? '').trim();
    const page = Math.max(1, toInt(req.query.page) ?? 1);
    const limit = Math.min(100, Math.max(1, toInt(req.query.limit) ?? 20));

    const filter = [];
    const authors = toArray(req.query.author).filter(Boolean);
    if (authors.length) filter.push(authors.map((a) => `authors = ${quote(a)}`).join(' OR '));

    const years = toArray(req.query.year).map(toInt).filter((y) => y !== null);
    if (years.length) filter.push(years.map((y) => `first_publish_year = ${y}`).join(' OR '));

    const yearFrom = toInt(req.query.yearFrom);
    const yearTo = toInt(req.query.yearTo);
    if (yearFrom !== null) filter.push(`first_publish_year >= ${yearFrom}`);
    if (yearTo !== null) filter.push(`first_publish_year <= ${yearTo}`);

    const result = await booksIndex.search(q, {
      filter: filter.length ? filter.map((f) => `(${f})`).join(' AND ') : undefined,
      facets: ['authors', 'first_publish_year'],
      sort: SORTS[req.query.sort] ?? undefined,
      page,
      hitsPerPage: limit,
      attributesToHighlight: ['title', 'authors'],
      highlightPreTag: '<mark>',
      highlightPostTag: '</mark>',
    });

    res.json({
      query: q,
      hits: result.hits,
      page: result.page,
      totalPages: result.totalPages,
      totalHits: result.totalHits,
      processingTimeMs: result.processingTimeMs,
      facets: {
        authors: result.facetDistribution?.authors ?? {},
        years: result.facetDistribution?.first_publish_year ?? {},
      },
      yearRange: result.facetStats?.first_publish_year ?? null,
    });
  } catch (err) {
    next(err);
  }
});

/** GET /api/books/:id – detalji jedne knjige iz MySQL-a */
router.get('/books/:id', async (req, res, next) => {
  try {
    const id = toInt(req.params.id);
    if (id === null) return res.status(400).json({ error: 'Neispravan id knjige' });

    const [[book]] = await pool.query('SELECT * FROM books WHERE id = ?', [id]);
    if (!book) return res.status(404).json({ error: 'Knjiga nije pronađena' });

    const [authors] = await pool.query(
      `SELECT a.id, a.ol_key, a.name
       FROM book_authors ba JOIN authors a ON a.id = ba.author_id
       WHERE ba.book_id = ? ORDER BY ba.position`,
      [id]
    );

    res.json({
      ...book,
      authors,
      cover_url: book.cover_id
        ? `https://covers.openlibrary.org/b/id/${book.cover_id}-L.jpg`
        : null,
      openlibrary_url: `https://openlibrary.org/works/${book.ol_key}`,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
