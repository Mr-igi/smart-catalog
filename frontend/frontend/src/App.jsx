import { useEffect, useState } from "react";
import { searchBooks } from "./api.js";
import Cover from "./Cover.jsx";
import Detail from "./Detail.jsx";

const EMPTY = { q: "", authors: [], years: [], yearFrom: "", yearTo: "", sort: "relevance", page: 1 };

// <mark> iz Meilisearch-a prikazujemo bez ubacivanja sirovog HTML-a
const Mark = ({ text = "" }) =>
  text.split(/<mark>(.*?)<\/mark>/g).map((part, i) => (i % 2 ? <mark key={i}>{part}</mark> : part));

function Facet({ title, counts, selected, onToggle, sort, searchable }) {
  const [filter, setFilter] = useState("");
  const names = [...new Set([...selected, ...Object.keys(counts).sort(sort(counts))])]
    .filter((n) => n.toLowerCase().includes(filter.toLowerCase()));
  return (
    <fieldset>
      <legend>{title}</legend>
      {searchable && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Nađi autora" aria-label="Nađi autora" />}
      <div className="options">
        {names.map((n) => (
          <label key={n}>
            <input type="checkbox" checked={selected.includes(n)} onChange={() => onToggle(n)} />
            <span>{n}</span>
            <small>{counts[n] ?? 0}</small>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function App() {
  const [hash, setHash] = useState(location.hash);
  const [query, setQuery] = useState(EMPTY);
  const [res, setRes] = useState({ hits: [], facets: { authors: {}, years: {} }, loading: true });

  useEffect(() => {
    const on = () => { setHash(location.hash); scrollTo(0, 0); };
    addEventListener("hashchange", on);
    return () => removeEventListener("hashchange", on);
  }, []);

  useEffect(() => {
    const c = new AbortController();
    const t = setTimeout(() => {
      setRes((r) => ({ ...r, loading: true }));
      searchBooks(query, c.signal)
        .then((d) => !c.signal.aborted && setRes({ ...d, loading: false }))
        .catch((e) => !c.signal.aborted && setRes((r) => ({ ...r, hits: [], totalHits: 0, totalPages: 0, loading: false, error: e.message })));
    }, 150);
    return () => { clearTimeout(t); c.abort(); };
  }, [query]);

  const update = (patch) => setQuery((q) => ({ ...q, page: 1, ...patch }));
  const toggle = (key) => (v) =>
    update({ [key]: query[key].includes(v) ? query[key].filter((x) => x !== v) : [...query[key], v] });
  const year = (key) => (e) => update({ [key]: e.target.value.replace(/\D/g, "") });
  const id = hash.match(/^#\/knjiga\/(\d+)$/)?.[1];

  return (
    <>
      <header><a href="#/" className="brand">Katalog knjiga</a></header>
      {id ? <Detail id={id} /> : (
        <main>
          <input className="search" type="search" autoFocus value={query.q} onChange={(e) => update({ q: e.target.value })}
            placeholder="Pretražite po naslovu ili autoru" aria-label="Pretraga" />
          <div className="layout">
            <aside>
              <Facet title="Autor" searchable counts={res.facets.authors} selected={query.authors} onToggle={toggle("authors")}
                sort={(c) => (a, b) => c[b] - c[a]} />
              <fieldset>
                <legend>Raspon godina</legend>
                <div className="range">
                  <input inputMode="numeric" maxLength={4} value={query.yearFrom} onChange={year("yearFrom")} placeholder="Od" aria-label="Godina od" />
                  <input inputMode="numeric" maxLength={4} value={query.yearTo} onChange={year("yearTo")} placeholder="Do" aria-label="Godina do" />
                </div>
              </fieldset>
              <Facet title="Godina" counts={res.facets.years} selected={query.years} onToggle={toggle("years")}
                sort={() => (a, b) => b - a} />
              <button onClick={() => setQuery(EMPTY)}>Obriši sve filtere</button>
            </aside>
            <section>
              <div className="bar">
                <p aria-live="polite">
                  {res.loading ? "Tražim…" : `Rezultata: ${res.totalHits ?? 0}`}
                  {!res.loading && !res.error && <small> za {res.processingTimeMs} ms</small>}
                </p>
                <select value={query.sort} onChange={(e) => update({ sort: e.target.value })} aria-label="Sortiranje">
                  <option value="relevance">Po relevantnosti</option>
                  <option value="year_desc">Najnovije prvo</option>
                  <option value="year_asc">Najstarije prvo</option>
                  <option value="title_asc">Po naslovu</option>
                </select>
              </div>
              {res.error && !res.loading && <p role="alert">Pretraga nije uspela: {res.error}. Proverite da li rade backend i Meilisearch.</p>}
              {!res.loading && !res.error && !res.totalHits && <p>Nema knjiga za ovu pretragu. Skratite upit ili obrišite filtere.</p>}
              <ul className="grid">
                {res.hits.map((b) => {
                  const f = b._formatted ?? b;
                  return (
                    <li key={b.id}>
                      <a href={`#/knjiga/${b.id}`}>
                        <Cover title={b.title} author={[b.authors].flat().join(", ")}
                          src={b.cover_url || (b.cover_id && `https://covers.openlibrary.org/b/id/${b.cover_id}-M.jpg`)} />
                        <h2><Mark text={f.title} /></h2>
                        <p><Mark text={[f.authors].flat().join(", ")} /></p>
                        <p>{b.first_publish_year}</p>
                      </a>
                    </li>
                  );
                })}
              </ul>
              {res.totalPages > 1 && (
                <nav>
                  <button disabled={query.page <= 1} onClick={() => update({ page: query.page - 1 })}>Prethodna</button>
                  <span>Strana {query.page} od {res.totalPages}</span>
                  <button disabled={query.page >= res.totalPages} onClick={() => update({ page: query.page + 1 })}>Sledeća</button>
                </nav>
              )}
            </section>
          </div>
        </main>
      )}
    </>
  );
}
