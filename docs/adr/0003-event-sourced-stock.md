# Stock is event-sourced so mistakes can be audited and detected

The owner wants to see when a mistake happened, how long it stood and what it cost. That needs the full history, so every change to **Stock** is kept as an **Event**, and a **Mistake** is fixed by a **Compensating Event**. The same history lets **Mistake Detection** flag a likely mistake as it happens.

## Rejected

- **Editing or deleting wrong events**: hides the mistake we want to learn from.
