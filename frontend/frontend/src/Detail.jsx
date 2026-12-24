import { useEffect, useState } from "react";
import { getBook } from "./api.js";
import Cover from "./Cover.jsx";

export default function Detail({ id }) {
  const [state, setState] = useState({});
  useEffect(() => {
    const c = new AbortController();
    setState({});
    getBook(id, c.signal)
      .then((book) => setState({ book }))
      .catch((e) => e.name !== "AbortError" && setState({ error: e.message }));
    return () => c.abort();
  }, [id]);
  const { book, error } = state;
  const author = book?.authors.map((a) => a.name).join(", ");
  return (
    <main>
      <a href="#/" className="link">Nazad na rezultate</a>
      {error && <p role="alert">{error}</p>}
      {!book && !error && <p>Učitavanje…</p>}
      {book && (
        <article className="detail">
          <Cover key={id} title={book.title} author={author} src={book.cover_url} />
          <div>
            <h1>{book.title}</h1>
            {book.subtitle && <p>{book.subtitle}</p>}
            <p className="by">{author || "Nepoznat autor"}</p>
            <dl>
              {[["Prvo izdanje", book.first_publish_year], ["Jezik", book.language],
                ["Broj strana", book.number_of_pages], ["ISBN", book.isbn]]
                .filter(([, v]) => v)
                .map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
            </dl>
            <p>{typeof book.description === "string" && book.description ? book.description : "Za ovu knjigu nema opisa."}</p>
            <a className="link" href={book.openlibrary_url} target="_blank" rel="noreferrer">Pogledaj na Open Library</a>
          </div>
        </article>
      )}
    </main>
  );
}
