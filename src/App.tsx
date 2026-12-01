import { type CSSProperties, type FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  AudioLines,
  Disc3,
  Headphones,
  Heart,
  Home,
  Library,
  ListMusic,
  LoaderCircle,
  Music2,
  Play,
  Search,
  Sparkles,
} from 'lucide-react';
import Player from './Player';
import { API_BASE } from './api';

type SearchFilter = 'songs' | 'videos';
type Track = {
  videoId: string;
  title: string;
  artist: string;
  album: string;
  duration: string;
  durationSeconds: number | null;
  thumbnail: string | null;
  kind: string;
  views: string;
};
type SearchResponse = {
  query: string;
  filter: SearchFilter;
  count: number;
  results: Track[];
};

type NavView = 'home' | 'search' | 'library';

const FAVORITES_KEY = 'rytmo:favorites:v1';

function readFavorites(): Track[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as Track[]) : [];
  } catch {
    return [];
  }
}

function App() {
  const [view, setView] = useState<NavView>('search');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<SearchFilter>('songs');
  const [results, setResults] = useState<Track[]>([]);
  const [favorites, setFavorites] = useState<Track[]>(readFavorites);
  const [selected, setSelected] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const currentList = useMemo(() => (view === 'library' ? favorites : results), [view, favorites, results]);

  async function runSearch(event?: FormEvent<HTMLFormElement>, nextQuery?: string) {
    event?.preventDefault();
    const term = (nextQuery ?? query).trim();
    if (!term) {
      setError('Ketik judul lagu atau nama artis dulu.');
      return;
    }

    setView('search');
    setQuery(term);
    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const params = new URLSearchParams({ q: term, filter, limit: '24' });
      const response = await fetch(`${API_BASE}/api/search?${params.toString()}`);
      const data = (await response.json()) as SearchResponse | { detail?: string };
      if (!response.ok) {
        throw new Error('detail' in data && data.detail ? data.detail : 'Pencarian gagal. Coba lagi.');
      }
      const payload = data as SearchResponse;
      setResults(payload.results ?? []);
    } catch (err) {
      setResults([]);
      setError(err instanceof Error ? err.message : 'Tidak bisa terhubung ke server RYTMO.');
    } finally {
      setLoading(false);
    }
  }

  function changeFilter(nextFilter: SearchFilter) {
    setFilter(nextFilter);
    if (query.trim()) {
      const params = new URLSearchParams({ q: query.trim(), filter: nextFilter, limit: '24' });
      setLoading(true);
      setError('');
      setSearched(true);
      fetch(`${API_BASE}/api/search?${params.toString()}`)
        .then(async (response) => {
          const data = await response.json();
          if (!response.ok) throw new Error(data.detail || 'Pencarian gagal.');
          return data as SearchResponse;
        })
        .then((data) => setResults(data.results ?? []))
        .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Pencarian gagal.'))
        .finally(() => setLoading(false));
    }
  }

  function toggleFavorite(track: Track) {
    setFavorites((previous) => {
      const exists = previous.some((item) => item.videoId === track.videoId);
      return exists ? previous.filter((item) => item.videoId !== track.videoId) : [track, ...previous];
    });
  }

  function isFavorite(track: Track) {
    return favorites.some((item) => item.videoId === track.videoId);
  }

  function selectTrack(track: Track) {
    setSelected(track);
    setQueue(currentList);
  }

  const queueIndex = selected ? queue.findIndex((item) => item.videoId === selected.videoId) : -1;
  const hasPrev = queueIndex > 0;
  const hasNext = queueIndex >= 0 && queueIndex < queue.length - 1;

  function playRelative(step: number) {
    const target = queue[queueIndex + step];
    if (target) setSelected(target);
  }

  function closePlayer() {
    setSelected(null);
    setPlaying(false);
  }

  function displayTitle() {
    if (view === 'library') return 'Koleksi kamu';
    if (view === 'home') return 'Temukan musik';
    return 'Cari musik';
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" onClick={() => setView('home')} aria-label="RYTMO home">
          <span className="brand-mark"><AudioLines size={21} strokeWidth={2.4} /></span>
          <span>RYTMO</span>
        </a>

        <div className="nav-group">
          <p className="nav-label">MENU</p>
          <button className={`nav-item ${view === 'home' ? 'active' : ''}`} onClick={() => setView('home')}>
            <Home size={18} /> <span>Beranda</span>
          </button>
          <button className={`nav-item ${view === 'search' ? 'active' : ''}`} onClick={() => setView('search')}>
            <Search size={18} /> <span>Cari musik</span>
          </button>
          <button className={`nav-item ${view === 'library' ? 'active' : ''}`} onClick={() => setView('library')}>
            <Library size={18} /> <span>Koleksi</span>
          </button>
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <div className="note-icon"><Headphones size={17} /></div>
            <div>
              <strong>Music for your flow</strong>
              <span>Discover something new.</span>
            </div>
          </div>
          <span className="sidebar-version">RYTMO WEB · GPL-3.0</span>
        </div>
      </aside>

      <main className={`main-content ${selected ? 'has-dock' : ''}`} id="top">
        <header className="topbar">
          <div className="topbar-caption"><span className="live-dot" /> YOUR MUSIC SPACE</div>
          <div className="topbar-right"><span className="topbar-pill"><Disc3 size={14} /> YouTube Music catalogue</span></div>
        </header>

        <section className="page-heading">
          <div>
            <p className="eyebrow"><Sparkles size={14} /> PLAY WHAT MOVES YOU</p>
            <h1>{displayTitle()}<span>.</span></h1>
            <p className="heading-copy">Cari lagu favoritmu, temukan rilisan baru, lalu putar lewat YouTube.</p>
          </div>
        </section>

        <form className="search-bar" onSubmit={(event) => runSearch(event)}>
          <Search size={20} className="search-icon" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari judul lagu, artis, atau video..."
            aria-label="Cari musik"
          />
          {query && <button className="clear-search" type="button" onClick={() => setQuery('')} aria-label="Hapus pencarian">×</button>}
          <button className="search-submit" type="submit" disabled={loading || !query.trim()}>
            {loading ? <LoaderCircle className="spin" size={17} /> : 'Cari'}
          </button>
        </form>

        {view === 'home' && !searched && (
          <section className="welcome-panel">
            <div className="welcome-copy">
              <span className="welcome-kicker">WELCOME TO RYTMO</span>
              <h2>Find your next<br /><em>favorite sound.</em></h2>
              <p>Mulai dari satu kata. RYTMO akan bantu kamu menjelajahi katalog YouTube Music.</p>
              <button className="primary-button" onClick={() => setView('search')}>Mulai mencari <ArrowUpRight size={17} /></button>
            </div>
            <div className="welcome-art" aria-hidden="true"><div className="art-orb orb-one" /><div className="art-orb orb-two" /><div className="art-disc"><AudioLines size={62} /></div><span className="art-word">RHYTHM<br />IN MOTION</span></div>
          </section>
        )}

        {view !== 'home' || searched ? (
          <section className="results-section">
            <div className="section-topline">
              <div>
                <p className="eyebrow">{view === 'library' ? 'SAVED TRACKS' : 'THE SOUND YOU’RE LOOKING FOR'}</p>
                <h2>{view === 'library' ? 'Favorit' : query ? `Hasil untuk “${query}”` : 'Mulai dengan pencarian'}</h2>
              </div>
              {view === 'search' && <div className="filter-tabs" role="tablist" aria-label="Jenis hasil">
                <button className={filter === 'songs' ? 'selected' : ''} onClick={() => changeFilter('songs')} type="button" role="tab" aria-selected={filter === 'songs'}>Lagu</button>
                <button className={filter === 'videos' ? 'selected' : ''} onClick={() => changeFilter('videos')} type="button" role="tab" aria-selected={filter === 'videos'}>Video</button>
              </div>}
            </div>

            {error && <div className="message error-message"><span>!</span><div><strong>Belum berhasil mencari</strong><p>{error}</p></div></div>}

            {loading ? (
              <div className="loading-state"><LoaderCircle className="spin" size={25} /><span>Lagi mencari di YouTube Music...</span></div>
            ) : currentList.length > 0 ? (
              <div className="track-list">
                {currentList.map((track, index) => (
                  <article className={`track-row ${selected?.videoId === track.videoId ? 'playing' : ''}`} key={track.videoId} style={{ '--i': Math.min(index, 12) } as CSSProperties}>
                    <button className="track-main" onClick={() => selectTrack(track)} type="button">
                      <span className="track-index">{String(index + 1).padStart(2, '0')}</span>
                      <span className="track-artwork">
                        {track.thumbnail ? <img src={track.thumbnail} alt="" loading="lazy" /> : <span className="art-placeholder"><Music2 size={22} /></span>}
                        <span className="art-play">{selected?.videoId === track.videoId && playing ? <span className="eq" aria-hidden="true"><i /><i /><i /></span> : <Play size={16} fill="currentColor" />}</span>
                      </span>
                      <span className="track-copy"><strong>{track.title}</strong><span>{track.artist}{track.album ? ` · ${track.album}` : ''}</span></span>
                    </button>
                    <span className="track-duration">{track.duration || '—'}</span>
                    <button className={`icon-button favorite-button ${isFavorite(track) ? 'favorited' : ''}`} type="button" onClick={() => toggleFavorite(track)} aria-label={isFavorite(track) ? 'Hapus dari favorit' : 'Simpan ke favorit'}>
                      <Heart size={17} fill={isFavorite(track) ? 'currentColor' : 'none'} />
                    </button>
                    <a className="external-link" href={`https://www.youtube.com/watch?v=${encodeURIComponent(track.videoId)}`} target="_blank" rel="noreferrer" aria-label="Buka di YouTube"><ArrowUpRight size={17} /></a>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">{view === 'library' ? <ListMusic size={25} /> : <Search size={25} />}</div>
                <strong>{view === 'library' ? 'Belum ada lagu favorit' : searched ? 'Hasilnya belum ditemukan' : 'Belum ada hasil pencarian'}</strong>
                <p>{view === 'library' ? 'Simpan lagu dengan menekan ikon hati.' : searched ? 'Coba kata kunci lain atau ganti tab Lagu dan Video.' : 'Ketik judul lagu atau nama artis pada kolom pencarian.'}</p>
              </div>
            )}
          </section>
        ) : null}

        {selected && (
          <Player
            track={selected}
            hasPrev={hasPrev}
            hasNext={hasNext}
            favorite={isFavorite(selected)}
            onPrev={() => playRelative(-1)}
            onNext={() => playRelative(1)}
            onToggleFavorite={() => toggleFavorite(selected)}
            onClose={closePlayer}
            onPlayingChange={setPlaying}
          />
        )}

        <footer className="footer"><span>RYTMO © 2026</span><span>Made for the rhythm in you.</span></footer>
      </main>
    </div>
  );
}

export default App;
