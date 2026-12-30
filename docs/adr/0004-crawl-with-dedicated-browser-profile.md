# The crawl uses real Chrome on its own profile and only reads pages

The owner logs in by hand in a separate browser profile, so the script never handles a password and sees no other site's session. It only opens and reads pages, slowly, and leaves every login or challenge to the owner.

## Rejected

- **Controlling the owner's everyday Chrome**: Cardmarket blocks it.
- **Copying cookies from the everyday profile**: fragile, and it would expose every site's cookies to the script.
- **Making the crawl a feature of the extension**: the owner preferred a separate script for a one-time job.
