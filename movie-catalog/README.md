# Movie Catalog

Browse-only movie catalog: search titles, open a card, and read details. It does not play movies, download files, or connect to torrents.

## Run

```bash
cd movie-catalog
npm install
npm run dev
```

Open `http://127.0.0.1:5174`.

Without `TMDB_API_KEY`, the app shows a small sample catalog. Set `TMDB_API_KEY` on the server to a TMDB v3 API key or API Read Access Token to load live lists, search, and details. `PORT` sets the API port and defaults to `8788`.

This product uses the TMDB API but is not endorsed or certified by TMDB.
