import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  Captions,
  Settings,
  PictureInPicture2,
  Sparkles,
  Loader2,
  Film,
  ArrowRight,
  Check
} from 'lucide-react';
import { api } from '../services/api';
import { useToast } from '../context/ToastContext';
import { loadYouTubeIframeApi } from '../utils/youtubeApi';

const formatTime = (secs) => {
  if (!Number.isFinite(secs) || secs < 0) return '0:00';
  const total = Math.floor(secs);
  const mins = Math.floor(total / 60);
  const rem = total % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
};

export const StreamPlayer = ({
  movie,
  nextMovie = null,
  onSelectMovie = null,
  onOpenTheater = null,
  autoPlay = true,
  compact = false
}) => {
  const { showToast } = useToast();

  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const ytWrapperRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const hideControlsTimerRef = useRef(null);
  const volumeRef = useRef(0.85);
  const isMutedRef = useRef(false);
  const playbackRateRef = useRef(1);
  const captionsRef = useRef(false);

  const movieId = movie?.id || movie?.tmdbId;
  const [streamInfo, setStreamInfo] = useState(null);
  const [streamVersion, setStreamVersion] = useState(0);
  const [ytFailed, setYtFailed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasEnded, setHasEnded] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedPercent, setBufferedPercent] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [quality, setQuality] = useState('1080p Studio');
  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverX, setHoverX] = useState(0);
  const [streamError, setStreamError] = useState(false);

  const youtubeId = (movie?.trailerId || streamInfo?.youtubeFallbackId || '').trim();
  // Always prioritize the YouTube video as the final stream whenever available
  const sourceMode = youtubeId && !ytFailed ? 'youtube' : 'native';

  const streamUrl = movieId
    ? `/api/stream/video/${encodeURIComponent(movieId)}?v=${streamVersion}&q=${encodeURIComponent(quality)}`
    : '';
  const captionsUrl = movieId
    ? `/api/stream/captions/${encodeURIComponent(movieId)}.vtt`
    : '';

  useEffect(() => {
    volumeRef.current = volume;
  }, [volume]);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  useEffect(() => {
    playbackRateRef.current = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    captionsRef.current = captionsEnabled;
  }, [captionsEnabled]);

  useEffect(() => {
    setYtFailed(false);
    setDuration(0);
    setBufferedPercent(0);
  }, [movieId]);

  // Fetch stream metadata & chapter markers
  useEffect(() => {
    if (!movieId) return;
    let active = true;
    setStreamError(false);
    setHasEnded(false);
    setIsBuffering(true);
    setCurrentTime(0);

    api
      .getStreamInfo(movieId)
      .then((info) => {
        if (active && info) setStreamInfo(info);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [movieId, streamVersion]);

  // Initialize & drive embedded YouTube IFrame Player inside our custom player UI
  useEffect(() => {
    if (sourceMode !== 'youtube' || !youtubeId) {
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore destroy errors
        }
        ytPlayerRef.current = null;
      }
      return undefined;
    }

    let cancelled = false;
    let pollTimer = null;
    setIsBuffering(true);
    setIsPlaying(false);
    setHasEnded(false);
    setStreamError(false);
    setCurrentTime(0);
    setDuration(0);
    setBufferedPercent(0);

    loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytWrapperRef.current || !YT?.Player) return;

        ytWrapperRef.current.innerHTML = '';
        const mountNode = document.createElement('div');
        mountNode.className = 'w-full h-full';
        ytWrapperRef.current.appendChild(mountNode);

        const player = new YT.Player(mountNode, {
          host: 'https://www.youtube-nocookie.com',
          videoId: youtubeId,
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: autoPlay ? 1 : 0,
            controls: 0,
            disablekb: 1,
            modestbranding: 1,
            rel: 0,
            iv_load_policy: 3,
            playsinline: 1,
            fs: 0,
            cc_load_policy: captionsRef.current ? 1 : 0,
            origin: window.location.origin
          },
          events: {
            onReady: (event) => {
              if (cancelled) return;
              const p = event.target;
              ytPlayerRef.current = p;
              try {
                const iframe = p.getIframe?.();
                if (iframe) {
                  iframe.className = 'w-full h-full pointer-events-none';
                }
                p.setVolume(Math.round(volumeRef.current * 100));
                if (isMutedRef.current) {
                  p.mute();
                } else {
                  p.unMute();
                }
                p.setPlaybackRate(playbackRateRef.current);
                const dur = p.getDuration?.() || 0;
                if (dur > 0) setDuration(dur);
                if (autoPlay) {
                  p.playVideo();
                }
              } catch {
                // ignore ready sync errors
              }
              setIsBuffering(false);

              pollTimer = setInterval(() => {
                if (cancelled || !ytPlayerRef.current) return;
                try {
                  const t = ytPlayerRef.current.getCurrentTime?.() || 0;
                  const d = ytPlayerRef.current.getDuration?.() || 0;
                  const frac = ytPlayerRef.current.getVideoLoadedFraction?.() || 0;
                  setCurrentTime(t);
                  if (d > 0) setDuration(d);
                  setBufferedPercent(Math.min(100, Math.max(0, frac * 100)));
                } catch {
                  // ignore polling errors
                }
              }, 250);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              const YTState = window.YT?.PlayerState || {};
              if (event.data === YTState.PLAYING) {
                setIsBuffering(false);
                setIsPlaying(true);
                setHasEnded(false);
                const d = event.target.getDuration?.() || 0;
                if (d > 0) setDuration(d);
              } else if (event.data === YTState.PAUSED) {
                setIsBuffering(false);
                setIsPlaying(false);
              } else if (event.data === YTState.BUFFERING) {
                setIsBuffering(true);
              } else if (event.data === YTState.ENDED) {
                setIsPlaying(false);
                setIsBuffering(false);
                setHasEnded(true);
                setShowControls(true);
              } else if (event.data === YTState.CUED || event.data === -1) {
                setIsBuffering(false);
              }
            },
            onError: () => {
              if (cancelled) return;
              setIsBuffering(false);
              setIsPlaying(false);
              setYtFailed(true);
              showToast('YouTube trailer unavailable to embed — playing Movie+ Native Stream.', 'info');
            }
          }
        });

        ytPlayerRef.current = player;
      })
      .catch(() => {
        if (cancelled) return;
        setIsBuffering(false);
        setYtFailed(true);
      });

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch {
          // ignore cleanup errors
        }
        ytPlayerRef.current = null;
      }
      if (ytWrapperRef.current) {
        ytWrapperRef.current.innerHTML = '';
      }
    };
  }, [sourceMode, youtubeId, autoPlay, showToast]);

  // Sync WebVTT / YouTube captions mode
  useEffect(() => {
    if (sourceMode === 'youtube' && ytPlayerRef.current) {
      try {
        if (captionsEnabled) {
          ytPlayerRef.current.loadModule?.('captions');
          ytPlayerRef.current.setOption?.('captions', 'track', { languageCode: 'en' });
        } else {
          ytPlayerRef.current.unloadModule?.('captions');
        }
      } catch {
        // ignore YT caption module errors
      }
      return;
    }

    const video = videoRef.current;
    if (!video || !video.textTracks || video.textTracks.length === 0) return;
    for (let i = 0; i < video.textTracks.length; i += 1) {
      video.textTracks[i].mode = captionsEnabled ? 'showing' : 'hidden';
    }
  }, [captionsEnabled, streamInfo, streamVersion, sourceMode]);

  // Auto-hide controls after inactivity while playing
  const scheduleControlsHide = useCallback(() => {
    setShowControls(true);
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    if (isPlaying && !showSettings) {
      hideControlsTimerRef.current = setTimeout(() => {
        setShowControls(false);
      }, 2600);
    }
  }, [isPlaying, showSettings]);

  useEffect(() => {
    scheduleControlsHide();
    return () => {
      if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current);
    };
  }, [isPlaying, showSettings, scheduleControlsHide]);

  // Fullscreen change listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    if (sourceMode === 'youtube') {
      const player = ytPlayerRef.current;
      if (!player) return;
      try {
        const state = player.getPlayerState?.();
        const YTState = window.YT?.PlayerState || {};
        if (state === YTState.PLAYING) {
          player.pauseVideo?.();
        } else {
          setHasEnded(false);
          player.playVideo?.();
        }
      } catch {
        // ignore YT play errors
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      setHasEnded(false);
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [sourceMode]);

  const seekBy = useCallback((delta) => {
    if (sourceMode === 'youtube') {
      const player = ytPlayerRef.current;
      if (!player) return;
      try {
        const total = player.getDuration?.() || duration;
        const curr = player.getCurrentTime?.() || currentTime;
        if (!Number.isFinite(total) || total <= 0) return;
        const nextTime = Math.max(0, Math.min(total, curr + delta));
        player.seekTo?.(nextTime, true);
        setCurrentTime(nextTime);
        setHasEnded(false);
      } catch {
        // ignore seek errors
      }
      return;
    }

    const video = videoRef.current;
    if (!video || !Number.isFinite(video.duration)) return;
    video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + delta));
    setHasEnded(false);
  }, [sourceMode, duration, currentTime]);

  const toggleMute = useCallback(() => {
    if (sourceMode === 'youtube') {
      const player = ytPlayerRef.current;
      if (!player) return;
      try {
        const nextMuted = !isMuted;
        if (nextMuted) {
          player.mute?.();
        } else {
          player.unMute?.();
          player.setVolume?.(Math.round((volume > 0 ? volume : 0.85) * 100));
        }
        setIsMuted(nextMuted);
      } catch {
        // ignore mute errors
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  }, [sourceMode, isMuted, volume]);

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    setIsMuted(val === 0);

    if (sourceMode === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setVolume?.(Math.round(val * 100));
        if (val === 0) {
          ytPlayerRef.current.mute?.();
        } else {
          ytPlayerRef.current.unMute?.();
        }
      } catch {
        // ignore YT volume errors
      }
      return;
    }

    if (videoRef.current) {
      videoRef.current.volume = val;
      videoRef.current.muted = val === 0;
    }
  };

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch {
      showToast('Picture-in-Picture is not supported in this browser.', 'info');
    }
  };

  // Keyboard shortcuts when player is focused or in theater
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if (e.key === ' ' || e.key.toLowerCase() === 'k') {
        e.preventDefault();
        togglePlay();
      } else if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'l') {
        e.preventDefault();
        seekBy(5);
      } else if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'j') {
        e.preventDefault();
        seekBy(-5);
      } else if (e.key.toLowerCase() === 'm') {
        toggleMute();
      } else if (e.key.toLowerCase() === 'f') {
        toggleFullscreen();
      } else if (e.key.toLowerCase() === 'c') {
        setCaptionsEnabled((prev) => !prev);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, seekBy, toggleMute, toggleFullscreen]);

  const handleTimelineClick = (e) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * duration;

    if (sourceMode === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.seekTo?.(targetTime, true);
        setCurrentTime(targetTime);
        setHasEnded(false);
      } catch {
        // ignore YT seek errors
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    video.currentTime = targetTime;
    setCurrentTime(targetTime);
    setHasEnded(false);
  };

  const handleTimelineMove = (e) => {
    if (!duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverTime(ratio * duration);
    setHoverX(e.clientX - rect.left);
  };

  const handleSpeedChange = (rate) => {
    setPlaybackRate(rate);
    if (sourceMode === 'youtube' && ytPlayerRef.current) {
      try {
        ytPlayerRef.current.setPlaybackRate?.(rate);
      } catch {
        // ignore speed errors
      }
    }
    if (videoRef.current) videoRef.current.playbackRate = rate;
  };

  const progressPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const chapters = sourceMode === 'native' ? (streamInfo?.chapters || []) : [];
  const sourceLabel =
    sourceMode === 'youtube'
      ? 'Movie+ Stream • HD'
      : 'Movie+ Native Reel • HTTP 206';

  return (
    <div
      ref={containerRef}
      onMouseMove={scheduleControlsHide}
      onMouseLeave={() => isPlaying && !showSettings && setShowControls(false)}
      className={`cinema-dark-surface relative w-full aspect-video bg-black overflow-hidden select-none group ${
        compact ? 'rounded-none' : 'rounded-2xl shadow-theater border border-white/10'
      }`}
    >
      {/* Embedded YouTube Trailer Player (clipped top/bottom overscan hides YT logo, title & More videos) */}
      {sourceMode === 'youtube' && youtubeId && (
        <div className="relative w-full h-full bg-black overflow-hidden">
          <div
            ref={ytWrapperRef}
            className="absolute inset-x-0 -top-[120px] h-[calc(100%+240px)]"
          />
          {!isPlaying && !isBuffering && (
            <div className="pointer-events-none absolute inset-0 z-[4] bg-black/30" />
          )}
          {/* Transparent click/hover overlay so clicks toggle playback inside our player */}
          <div
            onClick={togglePlay}
            onDoubleClick={toggleFullscreen}
            className="absolute inset-0 z-[5] cursor-pointer"
          />
        </div>
      )}

      {/* Native HTML5 Range-Streamed Video Element */}
      {sourceMode === 'native' && streamUrl && (
        <video
          ref={videoRef}
          key={`${movieId}-${streamVersion}-${quality}`}
          src={streamUrl}
          poster={movie?.backdrop || movie?.poster}
          autoPlay={autoPlay}
          playsInline
          crossOrigin="anonymous"
          preload="metadata"
          onClick={togglePlay}
          onDoubleClick={toggleFullscreen}
          onLoadStart={() => setIsBuffering(true)}
          onCanPlay={() => {
            setIsBuffering(false);
            if (videoRef.current) {
              videoRef.current.volume = volume;
              videoRef.current.playbackRate = playbackRate;
            }
          }}
          onWaiting={() => setIsBuffering(true)}
          onPlaying={() => {
            setIsBuffering(false);
            setIsPlaying(true);
            setHasEnded(false);
          }}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setHasEnded(true);
            setShowControls(true);
          }}
          onLoadedMetadata={(e) => {
            setDuration(e.currentTarget.duration || 0);
            if (e.currentTarget.textTracks?.[0]) {
              e.currentTarget.textTracks[0].mode = captionsEnabled ? 'showing' : 'hidden';
            }
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime || 0);
            if (v.buffered && v.buffered.length > 0 && v.duration) {
              const buffEnd = v.buffered.end(v.buffered.length - 1);
              setBufferedPercent(Math.min(100, (buffEnd / v.duration) * 100));
            }
          }}
          onError={() => {
            setIsBuffering(false);
            setStreamError(true);
          }}
          className="w-full h-full object-contain bg-black cursor-pointer"
        >
          {captionsUrl && (
            <track
              kind="subtitles"
              src={captionsUrl}
              srcLang="en"
              label="English CC"
              default
            />
          )}
        </video>
      )}

      {/* Subtle Top & Bottom Scrims */}
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/55 to-transparent transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/40 to-transparent transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Top Studio HUD */}
      <div
        className={`absolute top-3 left-4 right-4 z-20 flex items-center justify-between gap-3 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 border border-white/15 backdrop-blur-md text-[11px] font-semibold text-white shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-cinema-accent animate-pulse" />
            {sourceLabel}
          </span>
          <span className="hidden sm:inline text-xs font-medium text-slate-300 truncate">
            {movie?.title} ({movie?.year})
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenTheater && (
            <button
              type="button"
              onClick={onOpenTheater}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cinema-accent/90 hover:bg-cinema-accent text-[11px] font-bold text-white shadow-md transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Theater Mode</span>
            </button>
          )}
        </div>
      </div>

      {/* Buffering / Preparing Stream Spinner */}
      {isBuffering && !streamError && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/45 backdrop-blur-[2px] pointer-events-none">
          <div className="w-14 h-14 rounded-2xl bg-black/70 border border-white/15 flex items-center justify-center mb-3 shadow-2xl">
            <Loader2 className="w-7 h-7 text-cinema-accent animate-spin" />
          </div>
          <p className="text-xs font-semibold tracking-wide text-white">
            Preparing Movie+ Stream...
          </p>
        </div>
      )}

      {/* Center Play Overlay when paused & not ended */}
      {!isPlaying && !isBuffering && !hasEnded && !streamError && (
        <button
          type="button"
          onClick={togglePlay}
          aria-label="Play stream"
          className="absolute inset-0 z-10 flex items-center justify-center group/play"
        >
          <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-cinema-accent/90 hover:bg-cinema-accent text-white flex items-center justify-center shadow-glow-red ring-4 ring-white/15 transition-transform duration-200 group-hover/play:scale-110">
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
          </span>
        </button>
      )}

      {/* Stream Error Recovery */}
      {streamError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-cinema-950/90 p-6 text-center">
          <Film className="w-10 h-10 text-cinema-accent mb-3" />
          <p className="text-sm font-bold text-white">Stream temporarily unavailable</p>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            Retry connecting to the Movie+ Streaming Server.
          </p>
          <div className="flex items-center gap-2.5 mt-4">
            <button
              type="button"
              onClick={() => {
                setStreamError(false);
                setYtFailed(false);
                setStreamVersion((v) => v + 1);
              }}
              className="px-4 py-2 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white text-xs font-bold transition-colors"
            >
              Retry Stream
            </button>
          </div>
        </div>
      )}

      {/* End-of-Stream Up Next Overlay */}
      {hasEnded && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-6 text-center animate-in fade-in duration-200">
          <p className="text-[11px] font-bold uppercase tracking-widest text-cinema-cyan mb-1">
            Stream Complete
          </p>
          <h4 className="font-display font-bold text-lg sm:text-2xl text-white mb-4">
            {movie?.title}
          </h4>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (sourceMode === 'youtube' && ytPlayerRef.current) {
                  try {
                    ytPlayerRef.current.seekTo?.(0, true);
                    ytPlayerRef.current.playVideo?.();
                  } catch {
                    // ignore replay errors
                  }
                } else if (videoRef.current) {
                  videoRef.current.currentTime = 0;
                  videoRef.current.play().catch(() => {});
                }
                setHasEnded(false);
              }}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/15 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Replay Stream
            </button>

            {nextMovie && onSelectMovie && (
              <button
                type="button"
                onClick={() => onSelectMovie(nextMovie)}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cinema-accent hover:bg-cinema-accentHover text-white text-xs font-bold shadow-glow-red transition-all"
              >
                <span>Up Next: {nextMovie.title}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Bottom Custom Controls Bar */}
      <div
        className={`absolute inset-x-0 bottom-0 z-30 px-4 pb-3 pt-6 transition-opacity duration-300 ${
          showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* Interactive Timeline Scrubber */}
        <div
          onClick={handleTimelineClick}
          onMouseMove={handleTimelineMove}
          onMouseLeave={() => setHoverTime(null)}
          className="relative h-5 flex items-center cursor-pointer group/scrubber mb-1.5"
        >
          {hoverTime !== null && (
            <div
              style={{ left: `${hoverX}px` }}
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-black/90 border border-white/15 text-[10px] font-mono font-bold text-white pointer-events-none whitespace-nowrap"
            >
              {formatTime(hoverTime)}
            </div>
          )}

          <div className="relative w-full h-1.5 group-hover/scrubber:h-2 transition-all rounded-full bg-white/20 overflow-visible">
            {/* Buffered Progress */}
            <div
              style={{ width: `${bufferedPercent}%` }}
              className="absolute inset-y-0 left-0 rounded-full bg-white/30"
            />
            {/* Played Progress */}
            <div
              style={{ width: `${progressPercent}%` }}
              className="absolute inset-y-0 left-0 rounded-full bg-cinema-accent"
            />
            {/* Chapter Tick Markers */}
            {duration > 0 &&
              chapters.map((ch, idx) => {
                const pct = Math.min(98, Math.max(2, (ch.time / duration) * 100));
                return (
                  <span
                    key={idx}
                    style={{ left: `${pct}%` }}
                    title={ch.label}
                    className="absolute top-1/2 -translate-y-1/2 w-1 h-2.5 bg-white/60 rounded-full pointer-events-none"
                  />
                );
              })}
            {/* Scrubber Thumb */}
            <div
              style={{ left: `${progressPercent}%` }}
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-white shadow-glow-red scale-0 group-hover/scrubber:scale-100 transition-transform"
            />
          </div>
        </div>

        {/* Action Controls Row */}
        <div className="flex items-center justify-between gap-3">
          {/* Left Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="p-2 rounded-lg text-white hover:bg-white/10 transition-colors"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white" />}
            </button>

            <button
              type="button"
              onClick={() => seekBy(-5)}
              aria-label="Rewind 5 seconds"
              className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors hidden sm:inline-flex"
              title="Rewind 5s (J / ←)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => seekBy(5)}
              aria-label="Forward 5 seconds"
              className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors hidden sm:inline-flex"
              title="Forward 5s (L / →)"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume Controls */}
            <div className="flex items-center gap-1.5 group/vol">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Unmute' : 'Mute'}
                className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                aria-label="Volume"
                style={{
                  background: `linear-gradient(to right, #e50914 ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.25) ${(isMuted ? 0 : volume) * 100}%)`
                }}
                className="cinema-range w-14 sm:w-20 h-1 rounded-full hidden xs:block sm:block"
              />
            </div>

            {/* Time Readout */}
            <span className="text-[11px] sm:text-xs font-mono tabular-nums text-slate-200 ml-1">
              {formatTime(currentTime)} <span className="text-slate-500">/</span> {formatTime(duration)}
            </span>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1 sm:gap-2 relative">
            {/* Captions Toggle */}
            <button
              type="button"
              onClick={() => setCaptionsEnabled((c) => !c)}
              aria-label="Toggle closed captions"
              className={`px-2 py-1 rounded-lg text-xs font-bold border transition-colors flex items-center gap-1 ${
                captionsEnabled
                  ? 'bg-white/20 text-white border-white/30'
                  : 'text-slate-300 border-transparent hover:bg-white/10'
              }`}
              title="Closed Captions (C)"
            >
              <Captions className="w-4 h-4" />
              <span className="hidden md:inline text-[10px]">CC</span>
            </button>

            {/* Settings Popover Trigger */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowSettings((s) => !s)}
                aria-label="Playback settings"
                className={`p-1.5 rounded-lg transition-colors ${
                  showSettings ? 'bg-white/20 text-white' : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
                title="Playback Speed & Quality"
              >
                <Settings className="w-4 h-4" />
              </button>

              {showSettings && (
                <div className="absolute right-0 bottom-10 w-56 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-white/15 p-3 shadow-2xl z-40 text-xs space-y-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                      Playback Speed
                    </p>
                    <div className="grid grid-cols-5 gap-1">
                      {[0.5, 1, 1.25, 1.5, 2].map((rate) => (
                        <button
                          key={rate}
                          type="button"
                          onClick={() => handleSpeedChange(rate)}
                          className={`py-1 rounded-md font-semibold transition-colors ${
                            playbackRate === rate
                              ? 'bg-cinema-accent text-white'
                              : 'bg-white/5 text-slate-300 hover:bg-white/15'
                          }`}
                        >
                          {rate}x
                        </button>
                      ))}
                    </div>
                  </div>

                  {sourceMode === 'native' && (
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                        Stream Quality
                      </p>
                      <div className="space-y-1">
                        {(streamInfo?.qualities || ['1080p Studio', '720p HD', '480p Saver']).map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => {
                              setQuality(q);
                              setShowSettings(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg transition-colors ${
                              quality === q
                                ? 'bg-white/15 text-white font-semibold'
                                : 'text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            <span>{q}</span>
                            {quality === q && <Check className="w-3.5 h-3.5 text-cinema-cyan" />}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Picture-in-Picture (Native HTML5 video only) */}
            {sourceMode === 'native' && (
              <button
                type="button"
                onClick={togglePiP}
                aria-label="Picture in Picture"
                className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors hidden sm:inline-flex"
                title="Picture-in-Picture"
              >
                <PictureInPicture2 className="w-4 h-4" />
              </button>
            )}

            {/* Fullscreen */}
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
              className="p-1.5 rounded-lg text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              title="Fullscreen (F)"
            >
              {isFullscreen ? <Minimize className="w-4 h-4" /> : <Maximize className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
