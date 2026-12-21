# Keep every daily price-guide snapshot forever

The daily cron stores the full One Piece price guide as a dated snapshot and never prunes. It also upserts the product catalogue, which maps `idProduct` to card name, set, rarity and number. Price trends over time are the core of the selling stats, and at a few hundred MB a year they fit D1's free 5 GB for years. Revisit if storage nears the limit.
