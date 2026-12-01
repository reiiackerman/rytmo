import { type CSSProperties, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Heart,
  LoaderCircle,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

export type PlayerTrack = {
  videoId: string;
  title: string;
  artist: string;
  album: string;
};

type YTPlayer = {
  loadVideoById(videoId: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  setVolume(volume: number): void;
  mute(): void;
  unMute(): void;
  destroy(): void;
};

type YTEvent = { data: number };

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement,
        options: {
          videoId: string;
          width?: string | number;
          height?: string | number;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: YTEvent) => void;
            onError?: (event: YTEvent) => void;
          };
        },
      ) => YTPlayer;
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

// Kode state dari YouTube IFrame Player API
const STATE_ENDED = 0;
const STATE_PLAYING = 1;
const STATE_BUFFERING = 3;

let apiPromise: Promise<void> | null = null;

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (!apiPromise) {
    apiPromise = new Promise<void>((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve();
      };
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      script.onerror = () => {
        apiPromise = null;
        reject(new Error('Script YouTube gagal dimuat'));
      };
      document.head.appendChild(script);
    });
  }
  return apiPromise;
}

function errorMessage(code: number): string {
  if (code === 101 || code === 150) return 'Pemilik video tidak mengizinkan lagu ini diputar di luar YouTube.';
  if (code === 100) return 'Video ini sudah dihapus atau dibuat privat.';
  if (code === 2 || code === 5) return 'Video ini tidak bisa dimuat oleh player.';
  if (code === 153) return 'YouTube menolak embed karena referer tidak terkirim.';
  return 'Lagu ini tidak bisa diputar di sini.';
}

function formatTime(total: number): string {
  if (!Number.isFinite(total) || total < 0) return '0:00';
  const minutes = Math.floor(total / 60);
  const seconds = Math.floor(total % 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

type Props = {
  track: PlayerTrack;
  hasPrev: boolean;
  hasNext: boolean;
  favorite: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
  onClose: () => void;
  onPlayingChange: (playing: boolean) => void;
};

export default function Player({
  track,
  hasPrev,
  hasNext,
  favorite,
  onPrev,
  onNext,
  onToggleFavorite,
  onClose,
  onPlayingChange,
}: Props) {
  const holderRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const loadedIdRef = useRef(track.videoId);
  const trackRef = useRef(track);
  const nextRef = useRef({ hasNext, onNext });
  const playingCbRef = useRef(onPlayingChange);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(false);
  const [error, setError] = useState('');
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [scrub, setScrub] = useState<number | null>(null);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);

  trackRef.current = track;
  nextRef.current = { hasNext, onNext };
  playingCbRef.current = onPlayingChange;

  // Buat player sekali saja. Pergantian lagu memakai loadVideoById.
  useEffect(() => {
    let cancelled = false;
    let player: YTPlayer | null = null;
    const holder = holderRef.current;
    if (!holder) return;

    loadYouTubeApi()
      .then(() => {
        if (cancelled || !window.YT) return;
        const mount = document.createElement('div');
        holder.appendChild(mount);
        player = new window.YT.Player(mount, {
          videoId: trackRef.current.videoId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            playsinline: 1,
            rel: 0,
            disablekb: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (cancelled || !player) return;
              playerRef.current = player;
              player.setVolume(80);
              setReady(true);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const state = event.data;
              const isPlaying = state === STATE_PLAYING;
              setPlaying(isPlaying);
              setBuffering(state === STATE_BUFFERING);
              playingCbRef.current(isPlaying);
              if (isPlaying) setError('');
              if (state === STATE_ENDED && nextRef.current.hasNext) nextRef.current.onNext();
            },
            onError: (event) => {
              if (cancelled) return;
              setError(errorMessage(event.data));
              setPlaying(false);
              setBuffering(false);
              playingCbRef.current(false);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setError('Player YouTube gagal dimuat. Cek koneksi atau matikan ad blocker lalu coba lagi.');
      });

    return () => {
      cancelled = true;
      playerRef.current = null;
      playingCbRef.current(false);
      try {
        player?.destroy();
      } catch {
        /* abaikan */
      }
      holder.innerHTML = '';
    };
  }, []);

  // Ganti lagu tanpa membuat player baru
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !ready) return;
    if (loadedIdRef.current === track.videoId) return;
    loadedIdRef.current = track.videoId;
    setError('');
    setBuffering(true);
    setTime(0);
    setDuration(0);
    player.loadVideoById(track.videoId);
  }, [track.videoId, ready]);

  // Polling progress
  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      try {
        setTime(player.getCurrentTime() || 0);
        const total = player.getDuration() || 0;
        setDuration((previous) => (previous === total ? previous : total));
      } catch {
        /* player belum siap */
      }
    }, 400);
    return () => window.clearInterval(timer);
  }, [ready]);

  function togglePlay() {
    const player = playerRef.current;
    if (!player) return;
    if (playing) player.pauseVideo();
    else player.playVideo();
  }

  function commitScrub() {
    if (scrub === null) return;
    playerRef.current?.seekTo(scrub, true);
    setTime(scrub);
    setScrub(null);
  }

  function changeVolume(value: number) {
    setVolume(value);
    const player = playerRef.current;
    if (!player) return;
    player.setVolume(value);
    if (value > 0 && muted) {
      player.unMute();
      setMuted(false);
    }
  }

  function toggleMute() {
    const player = playerRef.current;
    if (!player) return;
    if (muted) player.unMute();
    else player.mute();
    setMuted(!muted);
  }

  const shownTime = scrub ?? time;
  const progress = duration > 0 ? Math.min(100, (shownTime / duration) * 100) : 0;
  const volumeShown = muted ? 0 : volume;
  const youtubeUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(track.videoId)}`;
  const validId = /^[a-zA-Z0-9_-]{11}$/.test(track.videoId);

  return (
    <aside className="player-dock" aria-label="Pemutar musik">
      <div className="dock-video">
        <div className="dock-holder" ref={holderRef} />
        {(error || !validId) && (
          <div className="dock-error" role="alert">
            <strong>Lagu tidak bisa diputar</strong>
            <p>{validId ? error : 'Video ID tidak valid.'}</p>
            <div className="dock-error-actions">
              <a href={youtubeUrl} target="_blank" rel="noreferrer">Buka di YouTube <ArrowUpRight size={14} /></a>
              {hasNext && <button type="button" onClick={onNext}>Lagu berikutnya</button>}
            </div>
          </div>
        )}
      </div>

      <div className="dock-body">
        <div className="dock-meta">
          <div className="dock-titles">
            <strong title={track.title}>{track.title}</strong>
            <span>{track.artist}{track.album ? ` · ${track.album}` : ''}</span>
          </div>
          <div className="dock-actions">
            <button
              type="button"
              className={`icon-button favorite-button ${favorite ? 'favorited' : ''}`}
              onClick={onToggleFavorite}
              aria-label={favorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
            >
              <Heart size={17} fill={favorite ? 'currentColor' : 'none'} />
            </button>
            <a className="external-link dock-link" href={youtubeUrl} target="_blank" rel="noreferrer" aria-label="Buka di YouTube">
              <ArrowUpRight size={17} />
            </a>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup pemutar">
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="dock-progress">
          <span>{formatTime(shownTime)}</span>
          <input
            type="range"
            className="range"
            min={0}
            max={Math.max(duration, 1)}
            step={0.5}
            value={Math.min(shownTime, Math.max(duration, 1))}
            style={{ '--p': `${progress}%` } as CSSProperties}
            disabled={!ready || duration <= 0}
            aria-label="Posisi lagu"
            onChange={(event) => setScrub(Number(event.target.value))}
            onPointerUp={commitScrub}
            onPointerCancel={commitScrub}
            onKeyUp={commitScrub}
          />
          <span>{formatTime(duration)}</span>
        </div>

        <div className="dock-controls">
          <div className="transport">
            <button type="button" className="icon-button" onClick={onPrev} disabled={!hasPrev} aria-label="Lagu sebelumnya">
              <SkipBack size={19} fill="currentColor" />
            </button>
            <button type="button" className="play-button" onClick={togglePlay} disabled={!ready} aria-label={playing ? 'Jeda' : 'Putar'}>
              {!ready || (buffering && !playing && !error) ? (
                <LoaderCircle className="spin-dark" size={22} />
              ) : playing ? (
                <Pause size={22} fill="currentColor" />
              ) : (
                <Play size={22} fill="currentColor" />
              )}
            </button>
            <button type="button" className="icon-button" onClick={onNext} disabled={!hasNext} aria-label="Lagu berikutnya">
              <SkipForward size={19} fill="currentColor" />
            </button>
          </div>

          <div className="volume">
            <button type="button" className="icon-button" onClick={toggleMute} aria-label={muted ? 'Aktifkan suara' : 'Bisukan'}>
              {volumeShown === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              className="range"
              min={0}
              max={100}
              value={volumeShown}
              style={{ '--p': `${volumeShown}%` } as CSSProperties}
              aria-label="Volume"
              onChange={(event) => changeVolume(Number(event.target.value))}
            />
          </div>
        </div>
      </div>
    </aside>
  );
}
