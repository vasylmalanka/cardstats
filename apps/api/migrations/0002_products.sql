-- docs/adr/0001-no-cardmarket-api.md
CREATE TABLE products (
  game TEXT NOT NULL,
  id_product INTEGER NOT NULL,
  name TEXT NOT NULL,
  id_category INTEGER NOT NULL,
  category_name TEXT NOT NULL,
  id_expansion INTEGER NOT NULL,
  id_metacard INTEGER NOT NULL,
  date_added TEXT NOT NULL,
  PRIMARY KEY (game, id_product)
);
