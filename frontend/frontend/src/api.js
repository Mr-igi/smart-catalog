export const LIMIT = 24;

async function get(url, signal) {
  const res = await fetch(url, { signal });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Server je vratio grešku ${res.status}`);
  }
  return res.json();
}

function search({ q, authors, years, yearFrom, yearTo, sort, page }, signal, limit = LIMIT) {
  const p = new URLSearchParams({ q, sort, page, limit });
  authors.forEach((a) => p.append("author", a));
  years.forEach((y) => p.append("year", y));
  if (yearFrom.length === 4) p.set("yearFrom", yearFrom);
  if (yearTo.length === 4) p.set("yearTo", yearTo);
  return get(`/api/search?${p}`, signal);
}

// Kada je filter izabran, njegove brojeve računamo bez njega,
// da bi i dalje mogle da se biraju dodatne vrednosti.
export async function searchBooks(query, signal) {
  const [main, noAuthor, noYear] = await Promise.all([
    search(query, signal),
    query.authors.length ? search({ ...query, authors: [], page: 1 }, signal, 1) : null,
    query.years.length ? search({ ...query, years: [], page: 1 }, signal, 1) : null,
  ]);
  return {
    ...main,
    facets: {
      authors: (noAuthor ?? main).facets.authors,
      years: (noYear ?? main).facets.years,
    },
  };
}

export const getBook = (id, signal) => get(`/api/books/${encodeURIComponent(id)}`, signal);
