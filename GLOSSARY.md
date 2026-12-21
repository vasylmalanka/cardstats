# cardstats

Tooling that helps one seller (the **Owner**) price, list and sell One Piece cards on Cardmarket.

## Catalogue and prices

**Product**:
One card printing as Cardmarket catalogues it, identified by `idProduct` (name, set, rarity, number).
_Avoid_: card (ambiguous with **Article**), item

**Product Catalogue**:
Cardmarket's published file that maps every `idProduct` of a game to its **Product** details.
_Avoid_: product list, singles file

**Price Guide**:
Cardmarket's published daily file of price figures (trend, low, average…) per `idProduct`.
_Avoid_: price list, price file

**Price Snapshot**:
One day's **Price Guide**, stored with its date. Snapshots are never pruned.
_Avoid_: price history row

## Stock

**Article**:
One offer in the **Owner**'s Cardmarket stock: a **Product** in a given condition, language and finish, with a quantity and a price.
_Avoid_: listing (as a noun), offer, stock item

**Stock**:
The **Owner**'s current set of **Articles**, as a **Projection** of the **Events**.
_Avoid_: inventory

**Event**:
An immutable fact about the **Owner**'s **Stock** (`CardListed`, `PriceChanged`, `ListingRemoved`, `CardSold`, `ListingImported`), appended and never changed.
_Avoid_: log entry, change record

**Compensating Event**:
An **Event** that corrects an earlier one; the only way a mistake is fixed.
_Avoid_: edit, fix-up, correction (as an operation on history)

**Projection**:
A read model rebuilt from **Events**, e.g. **Stock**. It can be dropped and rebuilt at any time.
_Avoid_: view (ambiguous with dashboard views), cache

**Mistake**:
An **Event** that a **Mistake Detection** rule flags, or that a later **Compensating Event** corrects.
_Avoid_: error

**Mistake Detection**:
Rules run over new **Events** that flag likely **Mistakes**, such as a price far below trend, an unexpected condition, language or finish, or a duplicate **Article**.

## Capture

**Crawl**:
The one-time, local, read-only import of the **Owner**'s existing **Stock** pages, emitting `ListingImported` **Events**.
_Avoid_: scrape, sync

**Extension**:
The Chromium extension that records the **Owner**'s actions on Cardmarket as **Events**.
_Avoid_: plugin, add-on

**Owner**:
The single seller cardstats serves; the only person who promotes issues and merges PRs.
_Avoid_: user, admin
