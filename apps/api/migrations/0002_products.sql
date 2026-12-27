-- Product Catalogue (ADR-0001, ADR-0008). Additive only. `game` lets other games be added without a migration.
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
