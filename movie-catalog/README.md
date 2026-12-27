# Movie Catalog

Browse-only movie catalog: search titles, open a card, and read details. It does not play movies, download files, or connect to torrents.

## Run

```bash
cd movie-catalog
npm install
npm run dev
```

Open `http://127.0.0.1:5174`.

Without `TMDB_API_KEY`, the app shows a small sample catalog. With the key set on the server, it loads live TMDB lists, search, and details.

This product uses the TMDB API but is not endorsed or certified by TMDB.
