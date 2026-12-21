# Stock is event-sourced so mistakes can be audited and detected

Every change to the owner's stock is an immutable **event** appended to a D1 table (`CardListed`, `PriceChanged`, `ListingRemoved`, `CardSold`, `ListingImported`, …). Current stock is a **projection** rebuilt from events. Mistakes (e.g. listed at €0.50 instead of €5.00) are fixed by appending a **compensating event**, never by editing history. That way the owner can see when a mistake happened, how long it stood and what it cost. **Mistake detection** rules run over the event stream and flag likely mistakes as they happen (price far below trend, wrong condition, language or foil, duplicate listing).

## Consequences

- No `UPDATE` or `DELETE` on the events table, ever. Projections may be dropped and rebuilt.
