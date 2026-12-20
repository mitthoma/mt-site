/**
 * The songs the music player plays, in order, and how it writes a time.
 *
 * scripts/visualizer-songs.py reads PLAYLIST from this file to write the
 * visualizer's loudness data (visualizer/songs.ts), so keep each entry on one
 * line in this exact form, with double quotes. Rerun the script when a track
 * changes. The files live in public/audio/.
 */

export interface Track {
  title: string;
  artist: string;
  src: string;
}

export const PLAYLIST: Track[] = [
  { title: "Sentient", artist: "Mitchell Thomas", src: "/audio/track2.m4a" },
  { title: "Neocortex", artist: "Mitchell Thomas", src: "/audio/track1.m4a" },
  { title: "Terminal", artist: "Mitchell Thomas", src: "/audio/track4.mp3" },
  { title: "Death's End", artist: "Mitchell Thomas", src: "/audio/track6.mp3" },
];

/** Seconds as m:ss. A length that is not known yet (0 or NaN) reads 0:00. */
export function formatClock(seconds: number): string {
  if (!seconds || Number.isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
