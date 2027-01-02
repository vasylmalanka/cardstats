-- docs/adr/0008-keep-every-price-snapshot.md
CREATE TABLE prices (
  id_product INTEGER NOT NULL,
  day TEXT NOT NULL,
  avg_cents INTEGER,
  low_cents INTEGER,
  avg7_cents INTEGER,
  PRIMARY KEY (id_product, day)
) WITHOUT ROWID;
