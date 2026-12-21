# The crawl runs real Chrome on a dedicated profile and only reads pages

The one-time stock import is a local script that launches real, visible Chrome with a dedicated persistent profile folder (`.crawl-profile/`, gitignored). The owner logs in to Cardmarket by hand in that window once. The script then only navigates to URLs (pagination included) and reads page content: no clicks, no typing. It waits a random 5–15 s between pages, is resumable, and pauses for the owner whenever a login page or Cloudflare challenge appears. It never tries to solve one. It sends `ListingImported` events to the API, parsing with the same `packages/core` parsers as the extension.

## Considered Options

- **Attaching Playwright to the owner's everyday Chrome over remote debugging**: Cardmarket blocks it.
- **Copying cookies out of the everyday Chrome profile**: they're Keychain-encrypted on macOS (fragile), and it would expose every site's cookies to the script.
- **Making the crawl a feature of the extension**: rejected by the owner in favour of a separate script.
