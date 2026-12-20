"use client";

import { useState, useRef, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { listenTo } from './visualizer/audio';

// The scene is only fetched the first time someone opens it.
const Visualizer = dynamic(() => import('./visualizer/Visualizer'), { ssr: false });
import { AnimatedBorderButton } from './AnimatedBorder';
import styles from './SpotifyPlayer.module.css';

interface Track {
  title: string;
  artist: string;
  src: string;
}

interface AudioPlayerProps {
  expandedFromMenu?: boolean;
  onClose?: () => void;
}

export default function AudioPlayer({ expandedFromMenu = false, onClose }: AudioPlayerProps = {}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isVisualizerOpen, setIsVisualizerOpen] = useState(false);

  useEffect(() => {
    if (expandedFromMenu) {
      setIsExpanded(true);
    }
  }, [expandedFromMenu]);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);
  
  // Add all your tracks here - put audio files in /public/audio/ folder
  const playlist: Track[] = [
    { title: "Sentient", artist: "Mitchell Thomas", src: "/audio/track2.m4a" },
    { title: "Neocortex", artist: "Mitchell Thomas", src: "/audio/track1.m4a" },
    { title: "Terminal", artist: "Mitchell Thomas", src: "/audio/track4.mp3" },
    { title: "Death's End", artist: "Mitchell Thomas", src: "/audio/track6.mp3" },

  ];
  
  const currentTrack = playlist[currentTrackIndex];

  useEffect(() => {
    if (audioRef.current) {
      const audio = audioRef.current;
      audio.onloadedmetadata = () => {
        setDuration(audio.duration);
      };
      audio.ontimeupdate = () => {
        setCurrentTime(audio.currentTime);
      };
      // Without this the player kept showing Pause after a song finished.
      audio.onended = () => {
        setIsPlaying(false);
      };
      // A new track starts at 0. The browser may have read the file's length
      // before this ran (the <audio> in the server HTML loads before
      // hydration), in which case loadedmetadata has already fired.
      setDuration(audio.readyState >= 1 && Number.isFinite(audio.duration) ? audio.duration : 0);
      setCurrentTime(0);
    }
  }, [currentTrackIndex]);

  // play() is refused when a file cannot load or the browser blocks it. The
  // player then goes back to Play instead of showing Pause over silence, and
  // the refusal is not left as an uncaught promise rejection.
  const startPlaying = (audio: HTMLAudioElement) => {
    setIsPlaying(true);
    audio.play()?.catch(() => {
      if (audioRef.current === audio) setIsPlaying(false);
    });
  };

  const handlePlayPause = () => {
    if (audioRef.current) {
      const audio = audioRef.current;
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        startPlaying(audio);
      }
    }
  };

  const selectTrack = (index: number) => {
    if (index !== currentTrackIndex) {
      setCurrentTrackIndex(index);
      setIsPlaying(false);
      setCurrentTime(0);
      // Auto-play the new track
      setTimeout(() => {
        if (audioRef.current) startPlaying(audioRef.current);
      }, 100);
    }
  };

  const nextTrack = () => {
    const nextIndex = (currentTrackIndex + 1) % playlist.length;
    selectTrack(nextIndex);
  };

  const previousTrack = () => {
    const prevIndex = currentTrackIndex === 0 ? playlist.length - 1 : currentTrackIndex - 1;
    selectTrack(prevIndex);
  };

  const formatTime = (seconds: number) => {
    if (!seconds || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (audioRef.current && duration) {
      const newTime = Number(e.target.value);
      audioRef.current.currentTime = newTime;
      setCurrentTime(newTime);
    }
  };

  const progress = duration ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <>
      <audio ref={audioRef} src={currentTrack.src} key={currentTrackIndex} />
      <div className={styles.dock}>
        {isExpanded ? (
          <div className={styles.panel} role="region" aria-label="Music player">
            <div className={styles.head}>
              <span className={styles.headTitle}>
                <i className={`${styles.headLed} ${isPlaying ? styles.headLedOn : ''}`} aria-hidden="true" />
                Produced by me
                <span className={styles.headCount}>{playlist.length} tracks</span>
              </span>
              <button
                type="button"
                aria-label="Close the music player"
                className={styles.close}
                onClick={() => {
                  setIsExpanded(false);
                  if (onClose) onClose();
                }}
              >
                <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M1 1l10 10M11 1L1 11" stroke="currentColor" strokeWidth="1.3" /></svg>
              </button>
            </div>

            <div className={styles.now}>
              <div className={styles.nowTitle}>{currentTrack.title}</div>
              <div className={styles.nowArtist}>{currentTrack.artist}</div>
              <div className={styles.bars} data-playing={isPlaying || undefined} aria-hidden="true">
                <i /><i /><i /><i /><i />
              </div>
            </div>

            <div className={styles.controls}>
              <button type="button" onClick={previousTrack} className={styles.ctl} aria-label="Previous track">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M3 2v12" stroke="currentColor" strokeWidth="1.5" /><path d="M14 2.5v11L5 8z" fill="currentColor" /></svg>
              </button>
              <button
                type="button"
                onClick={handlePlayPause}
                className={`${styles.ctl} ${styles.play} ${isPlaying ? styles.playOn : ''}`}
                aria-label={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? (
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2h3v12H4zM9 2h3v12H9z" fill="currentColor" /></svg>
                ) : (
                  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 2l10 6-10 6z" fill="currentColor" /></svg>
                )}
              </button>
              <button type="button" onClick={nextTrack} className={styles.ctl} aria-label="Next track">
                <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M13 2v12" stroke="currentColor" strokeWidth="1.5" /><path d="M2 2.5v11L11 8z" fill="currentColor" /></svg>
              </button>
            </div>

            <div className={styles.seekRow}>
              <input
                type="range"
                className={styles.seek}
                min={0}
                max={duration || 0}
                step={0.1}
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                disabled={!duration}
                aria-label="Position in track"
                aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
                style={{ ['--p' as string]: `${progress}%` }}
              />
              <div className={styles.times}>
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Opens the full-screen visualizer, which draws from whatever is playing. */}
            <button
              type="button"
              onClick={() => {
                // Starting to listen has to happen inside the click itself, or some browsers refuse it.
                if (audioRef.current) listenTo(audioRef.current);
                setIsVisualizerOpen(true);
              }}
              className={`visualizer-open ${styles.visualizer}`}
            >
              <span>Open visualizer</span>
              {/* Five bars, the same idea as the scene it opens. */}
              <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden="true" fill="currentColor">
                <rect x="0" y="8" width="2.5" height="6" /><rect x="4.9" y="3" width="2.5" height="11" /><rect x="9.8" y="0" width="2.5" height="14" /><rect x="14.6" y="5" width="2.5" height="9" /><rect x="19.5" y="9" width="2.5" height="5" />
              </svg>
            </button>

            <ol className={`${styles.list} custom-scrollbar`}>
              {playlist.map((track, index) => {
                const current = index === currentTrackIndex;
                return (
                  <li key={track.src}>
                    <button
                      type="button"
                      onClick={() => selectTrack(index)}
                      className={`${styles.track} ${current ? styles.trackOn : ''}`}
                      aria-current={current ? 'true' : undefined}
                    >
                      <span className={styles.trackNo}>{String(index + 1).padStart(2, '0')}</span>
                      <span className={styles.trackName}>{track.title}</span>
                      {current && isPlaying ? <span className={styles.trackState}>playing</span> : null}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
          // Minimized button. Hidden on phones, where the menu opens the player.
          <div className="hidden md:block" onContextMenu={(e) => { e.preventDefault(); setIsExpanded(true); }}>
            <AnimatedBorderButton
              onClick={() => setIsExpanded(true)}
              index={isPlaying ? '▶' : 'AUD'}
              active={isPlaying}
              aria-label="Open audio player"
            >
              Music produced by me
            </AnimatedBorderButton>
          </div>
        )}
      </div>

      {/* Visualizer */}
      {isVisualizerOpen && <Visualizer
        isOpen={isVisualizerOpen}
        onClose={() => setIsVisualizerOpen(false)}
        audioRef={audioRef}
        isPlaying={isPlaying}
        title={currentTrack.title}
        artist={currentTrack.artist}
        trackNumber={currentTrackIndex + 1}
        trackCount={playlist.length}
        currentTime={currentTime}
        duration={duration}
        onPlayPause={handlePlayPause}
        onNext={nextTrack}
        onPrevious={previousTrack}
        onSeek={(seconds) => {
          if (audioRef.current) {
            audioRef.current.currentTime = seconds;
            setCurrentTime(seconds);
          }
        }}
      />}
    </>
  );
}