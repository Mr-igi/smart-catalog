-- Šema baze za katalog knjiga

CREATE TABLE IF NOT EXISTS authors (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ol_key VARCHAR(32) NOT NULL UNIQUE,          -- npr. OL23919A
  name VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_authors_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS books (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ol_key VARCHAR(32) NOT NULL UNIQUE,          -- npr. OL82563W (Open Library "work")
  title VARCHAR(500) NOT NULL,
  subtitle VARCHAR(500) NULL,
  first_publish_year SMALLINT NULL,
  number_of_pages INT UNSIGNED NULL,
  cover_id INT UNSIGNED NULL,                  -- https://covers.openlibrary.org/b/id/{cover_id}-M.jpg
  isbn VARCHAR(20) NULL,
  languages JSON NULL,                         -- npr. ["eng","srp"]
  subjects JSON NULL,                          -- npr. ["Fantasy","Magic"]
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_books_title (title),
  INDEX idx_books_year (first_publish_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS book_authors (
  book_id INT UNSIGNED NOT NULL,
  author_id INT UNSIGNED NOT NULL,
  position TINYINT UNSIGNED NOT NULL DEFAULT 0, -- redosled autora na knjizi
  PRIMARY KEY (book_id, author_id),
  CONSTRAINT fk_ba_book FOREIGN KEY (book_id) REFERENCES books(id) ON DELETE CASCADE,
  CONSTRAINT fk_ba_author FOREIGN KEY (author_id) REFERENCES authors(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
