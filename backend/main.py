from __future__ import annotations

import os
from functools import lru_cache
from threading import Lock
from typing import Any, Literal

from fastapi import FastAPI, HTTPException, Query
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from ytmusicapi import YTMusic

app = FastAPI(
    title="RYTMO API",
    version="1.0.0",
    description="Public YouTube Music catalogue search for the RYTMO web app.",
)

# Vite's dev proxy normally keeps requests same-origin. The other origins cover
# the Capacitor Android WebView (https://localhost by default). Add more with
# CORS_ORIGINS="https://example.com,https://other.example".
DEFAULT_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://localhost",
    "http://localhost",
    "capacitor://localhost",
]
EXTRA_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=DEFAULT_ORIGINS + EXTRA_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

_client_lock = Lock()


@lru_cache(maxsize=1)
def get_client() -> YTMusic:
    # No auth file, OAuth token, Google Cloud project, or API key is used.
    # This only accesses the public YouTube Music catalogue.
    return YTMusic()


def _text(value: Any) -> str:
    if value is None:
        return ""
    return str(value).strip()


def _artist_names(value: Any) -> str:
    if not isinstance(value, list):
        return _text(value)
    names: list[str] = []
    for artist in value:
        if isinstance(artist, dict) and artist.get("name"):
            names.append(_text(artist["name"]))
        elif isinstance(artist, str):
            names.append(artist.strip())
    return ", ".join(name for name in names if name)


def _thumbnail(item: dict[str, Any]) -> str | None:
    thumbnails = item.get("thumbnails")
    if not isinstance(thumbnails, list):
        return None
    for thumb in reversed(thumbnails):
        if isinstance(thumb, dict):
            url = _text(thumb.get("url"))
            if url.startswith("https://"):
                return url
    return None


def _normalize(item: dict[str, Any], kind: str) -> dict[str, Any] | None:
    video_id = _text(item.get("videoId"))
    # A YouTube embedded player needs a video ID. Ignore results that are
    # artists/albums/playlists rather than playable video entries.
    if not video_id:
        return None

    album = item.get("album")
    album_name = _text(album.get("name")) if isinstance(album, dict) else _text(album)
    duration = _text(item.get("duration"))
    duration_seconds = item.get("duration_seconds")
    if not isinstance(duration_seconds, (int, float)):
        duration_seconds = None

    return {
        "videoId": video_id,
        "title": _text(item.get("title")) or "Untitled",
        "artist": _artist_names(item.get("artists")) or _text(item.get("author")) or "Unknown artist",
        "album": album_name,
        "duration": duration,
        "durationSeconds": duration_seconds,
        "thumbnail": _thumbnail(item),
        "kind": kind,
        "views": _text(item.get("views")),
    }


def _search_catalogue(query: str, filter_type: Literal["songs", "videos"], limit: int) -> list[dict[str, Any]]:
    client = get_client()
    # ytmusicapi uses a synchronous requests session. Serialize access to its
    # shared session and run it in FastAPI's thread pool so the event loop stays free.
    with _client_lock:
        raw_results = client.search(query, filter=filter_type, limit=limit)

    normalized: list[dict[str, Any]] = []
    for item in raw_results:
        if isinstance(item, dict):
            result = _normalize(item, filter_type)
            if result:
                normalized.append(result)
    return normalized


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "rytmo-api"}


@app.get("/api/search")
async def search_music(
    q: str = Query(..., min_length=1, max_length=120, description="Judul lagu atau nama artis"),
    filter: Literal["songs", "videos"] = Query("songs"),
    limit: int = Query(20, ge=1, le=30),
) -> dict[str, Any]:
    query = q.strip()
    if not query:
        raise HTTPException(status_code=422, detail="Masukkan judul lagu atau nama artis.")

    try:
        results = await run_in_threadpool(_search_catalogue, query, filter, limit)
    except Exception as exc:  # upstream may change or temporarily reject requests
        raise HTTPException(
            status_code=502,
            detail="Pencarian YouTube Music sedang tidak tersedia. Coba lagi sebentar.",
        ) from exc

    return {
        "query": query,
        "filter": filter,
        "count": len(results),
        "results": results,
        "source": "YouTube Music public catalogue via ytmusicapi",
    }
