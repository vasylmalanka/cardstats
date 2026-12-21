# Cardmarket data comes from public files, a one-time crawl and the extension: no API

Cardmarket's API isn't available to us, so cardstats gets its data from three sources. The public One Piece **price guide** and **product catalogue** JSON files, downloaded daily. A **one-time crawl** of the owner's own stock pages to import existing listings. A Chromium **extension** that records the owner's listing, edit, removal and sale actions from then on. Only One Piece is in scope, but every table carries a `game` column so other games can be added without a migration.
