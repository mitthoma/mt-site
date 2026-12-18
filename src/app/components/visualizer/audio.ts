// Listens to the page's <audio> element so the visualizer can draw what is
// actually playing.
//
// One AudioContext for the page, made on the first click that opens the
// visualizer. Once an element is routed through it, that element's sound
// reaches the speakers only through it, so the context is kept running for as
// long as the page lives.

/**
 * Whether the scene follows the music. It does not: the owner watched it
 * follow every kick and found it too much, so the city now runs at one steady
 * pace whatever is playing. Nothing listens to the audio while this is false,
 * so the player's sound is never rerouted. Everything that reacted is still
 * here, and setting this to true brings it back.
 */
export const REACTS_TO_MUSIC = false;

export const BANDS = 96;
export const WAVE = 256;

let context: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let freq: Uint8Array | null = null;
let time: Uint8Array | null = null;
/** First and last frequency bin of each band. Bands are spaced by pitch, not by hertz. */
let edges: Int32Array | null = null;
const tapped = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

/**
 * Starts listening to this element. Call it from a click or key press.
 * Returns false where the browser has no Web Audio, and the visualizer then
 * draws its idle motion instead.
 */
export function listenTo(element: HTMLMediaElement): boolean {
  if (!REACTS_TO_MUSIC) return false;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return false;
    if (!context) {
      context = new Ctor();
      analyser = context.createAnalyser();
      analyser.fftSize = 2048;
      // Low enough that a kick is still a jump when it gets here, and not a swell.
      analyser.smoothingTimeConstant = 0.5;
      analyser.connect(context.destination);
      freq = new Uint8Array(analyser.frequencyBinCount);
      time = new Uint8Array(analyser.fftSize);
      const hertzPerBin = context.sampleRate / analyser.fftSize;
      edges = new Int32Array(BANDS + 1);
      for (let i = 0; i <= BANDS; i++) {
        // 32 Hz up to about 13 kHz, each band the same musical width.
        const hertz = 32 * 2 ** ((i * 8.7) / BANDS);
        edges[i] = Math.min(analyser.frequencyBinCount - 1, Math.max(1, Math.round(hertz / hertzPerBin)));
      }
    }
    if (!tapped.has(element)) {
      const source = context.createMediaElementSource(element);
      source.connect(analyser as AnalyserNode);
      tapped.set(element, source);
    }
    void context.resume();
    return true;
  } catch {
    return false;
  }
}

/** A tab that was in the background can come back with the context asleep, which would mean silence. */
export function wake(): void {
  if (context && context.state === 'suspended') void context.resume();
}

/**
 * Fills `bands` (0 to 1, low notes first) and `wave` (-1 to 1). Returns
 * false when there is nothing to hear, so the caller can fall back.
 */
export function read(bands: Float32Array, wave: Float32Array): boolean {
  if (!analyser || !freq || !time || !edges) return false;
  analyser.getByteFrequencyData(freq);
  analyser.getByteTimeDomainData(time);
  let heard = 0;
  for (let i = 0; i < BANDS; i++) {
    const from = edges[i];
    const to = Math.max(from + 1, edges[i + 1]);
    let sum = 0;
    let peak = 0;
    for (let bin = from; bin < to; bin++) {
      const v = freq[bin];
      sum += v;
      if (v > peak) peak = v;
    }
    // High notes carry less energy than low ones, so they are lifted to be seen at all.
    const lifted = ((sum / (to - from)) * 0.6 + peak * 0.4) / 255 * (1 + (i / BANDS) * 0.9);
    const value = Math.min(1, lifted) ** 1.35;
    bands[i] = value;
    heard += value;
  }
  const stride = time.length / WAVE;
  for (let i = 0; i < WAVE; i++) wave[i] = (time[Math.floor(i * stride)] - 128) / 128;
  return heard > 0.05;
}
