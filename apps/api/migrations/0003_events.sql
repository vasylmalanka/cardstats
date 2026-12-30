CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  occurred_at TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  body TEXT NOT NULL
);

CREATE TABLE stock_articles (
  article_id INTEGER PRIMARY KEY,
  id_product INTEGER NOT NULL,
  condition TEXT NOT NULL,
  language TEXT NOT NULL,
  finish TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  price_cents INTEGER NOT NULL
);
