import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { sampleList, sampleMovie, sampleSearch } from "./sample-catalog.js";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const DIST = join(ROOT, "dist");
const PORT = Number(process.env.PORT || 8788);
const DEV = process.argv.includes("--dev");
const TMDB_BASE = "https://api.themoviedb.org/3";
const LIST_PATHS = {
  popular: "/movie/popular",
  top_rated: "/movie/top_rated",
  now_playing: "/movie/now_playing",
};

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function tmdbKey() {
  const value = process.env.TMDB_API_KEY;
  return typeof value === "string" && value.trim() ? value.trim() : "";
}

function sendJson(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  res.end(payload);
}

function parseId(value) {
  if (!value) return null;
  for (const char of value) {
    if (char < "0" || char > "9") return null;
  }
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function tmdbUsesBearer(credential) {
  return credential.startsWith("eyJ") || credential.includes(".");
}

async function tmdbGet(path, params, options = {}) {
  const credential = tmdbKey();
  const url = new URL(TMDB_BASE + path);
  if (options.language !== false) {
    url.searchParams.set("language", "en-US");
  }
  url.searchParams.set("include_adult", "false");
  if (!tmdbUsesBearer(credential)) {
    url.searchParams.set("api_key", credential);
  }
  for (const [key, value] of Object.entries(params || {})) {
    url.searchParams.set(key, String(value));
  }
  const headers = { Accept: "application/json" };
  if (tmdbUsesBearer(credential)) {
    headers.Authorization = `Bearer ${credential}`;
  }
  const response = await fetch(url, { headers });
  if (!response.ok) {
    const error = new Error("TMDB request failed");
    error.status = response.status;
    throw error;
  }
  return response.json();
}

function cardFromTmdb(movie) {
  return {
    id: movie.id,
    title: movie.title,
    release_date: movie.release_date || "",
    vote_average: movie.vote_average || 0,
    poster_path: movie.poster_path || "",
    overview: movie.overview || "",
  };
}

function trailerKey(videos) {
  const results = Array.isArray(videos?.results) ? videos.results : [];
  const trailer = results.find(
    (video) => video.site === "YouTube" && video.type === "Trailer" && video.key,
  );
  return trailer ? trailer.key : "";
}

async function handleApi(req, res, url) {
  const usingSample = !tmdbKey();

  if (url.pathname === "/api/status") {
    sendJson(res, 200, { source: usingSample ? "sample" : "tmdb" });
    return;
  }

  if (url.pathname === "/api/catalog") {
    const list = url.searchParams.get("list") || "popular";
    if (!LIST_PATHS[list]) {
      sendJson(res, 400, { error: "Unknown list" });
      return;
    }
    if (usingSample) {
      sendJson(res, 200, { source: "sample", results: sampleList(list) });
      return;
    }
    const data = await tmdbGet(LIST_PATHS[list], { page: 1 });
    sendJson(res, 200, {
      source: "tmdb",
      results: (data.results || []).map(cardFromTmdb),
    });
    return;
  }

  if (url.pathname === "/api/search") {
    const query = (url.searchParams.get("q") || "").trim();
    if (!query) {
      sendJson(res, 400, { error: "Search query required" });
      return;
    }
    if (query.length > 80) {
      sendJson(res, 400, { error: "Search query too long" });
      return;
    }
    if (usingSample) {
      sendJson(res, 200, { source: "sample", results: sampleSearch(query) });
      return;
    }
    const data = await tmdbGet("/search/movie", { query, page: 1 });
    sendJson(res, 200, {
      source: "tmdb",
      results: (data.results || []).map(cardFromTmdb),
    });
    return;
  }

  if (url.pathname.startsWith("/api/movie/")) {
    const id = parseId(url.pathname.slice("/api/movie/".length));
    if (!id) {
      sendJson(res, 400, { error: "Invalid movie id" });
      return;
    }
    if (usingSample) {
      const movie = sampleMovie(id);
      if (!movie) {
        sendJson(res, 404, { error: "Movie not found" });
        return;
      }
      sendJson(res, 200, { source: "sample", movie });
      return;
    }
    const data = await tmdbGet(`/movie/${id}`, {
      append_to_response: "credits",
    });
    let videos = { results: [] };
    try {
      videos = await tmdbGet(`/movie/${id}/videos`, {}, { language: false });
    } catch {
      videos = { results: [] };
    }
    sendJson(res, 200, {
      source: "tmdb",
      movie: {
        id: data.id,
        title: data.title,
        release_date: data.release_date || "",
        vote_average: data.vote_average || 0,
        poster_path: data.poster_path || "",
        backdrop_path: data.backdrop_path || "",
        overview: data.overview || "",
        runtime: data.runtime || 0,
        genres: (data.genres || []).map((genre) => genre.name),
        cast: (data.credits?.cast || []).slice(0, 8).map((person) => person.name),
        trailer_youtube_key: trailerKey(videos),
      },
    });
    return;
  }

  sendJson(res, 404, { error: "Not found" });
}

async function serveStatic(req, res, url) {
  let relative = url.pathname === "/" ? "/index.html" : url.pathname;
  relative = normalize(relative).replace(/^(\.\.[/\\])+/, "");
  const filePath = join(DIST, relative);
  if (!filePath.startsWith(DIST) || !existsSync(filePath)) {
    const fallback = join(DIST, "index.html");
    if (!existsSync(fallback)) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Build the catalog first.");
      return;
    }
    const html = await readFile(fallback);
    res.writeHead(200, { "Content-Type": MIME[".html"] });
    res.end(html);
    return;
  }
  const body = await readFile(filePath);
  res.writeHead(200, { "Content-Type": MIME[extname(filePath)] || "application/octet-stream" });
  res.end(body);
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url || "/", `http://${req.headers.host || "127.0.0.1"}`);
    if (url.pathname.startsWith("/api/")) {
      if (req.method !== "GET") {
        sendJson(res, 405, { error: "Method not allowed" });
        return;
      }
      await handleApi(req, res, url);
      return;
    }
    if (DEV) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }
    await serveStatic(req, res, url);
  } catch (error) {
    sendJson(res, error.status && error.status < 500 ? error.status : 502, {
      error: "Catalog request failed",
    });
  }
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Movie catalog API on http://127.0.0.1:${PORT}`);
});

if (DEV) {
  const viteBin = join(ROOT, "node_modules", "vite", "bin", "vite.js");
  const vite = spawn(process.execPath, [viteBin, "--host", "127.0.0.1", "--port", "5174"], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env,
  });
  vite.on("exit", (code) => {
    process.exit(code || 0);
  });
}
