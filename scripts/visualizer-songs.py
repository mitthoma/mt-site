#!/usr/bin/env python3
"""
Reads the site's songs once, ahead of time, so each visualizer can follow
the shape of its own song: where it is loud or quiet in the low, middle and
high end, eight times a second, and where its sections change.

Nothing listens to the audio in the browser. The visualizer reads these
numbers at the player's current time, so it follows the song without
reacting to every kick.

    pip install numpy      (and ffmpeg on the PATH)
    python3 scripts/visualizer-songs.py

Writes src/app/components/visualizer/songs.ts. Run it again whenever a track
in src/app/components/playlist.ts changes.
"""

import base64
import json
import os
import re
import subprocess

import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
PLAYER = os.path.join(ROOT, "src", "app", "components", "playlist.ts")
OUT = os.path.join(ROOT, "src", "app", "components", "visualizer", "songs.ts")
SR = 22050
RATE = 8  # readings a second
HOP = SR // RATE


def tracks():
    text = open(PLAYER).read()
    return re.findall(r'title:\s*"([^"]+)",\s*artist:\s*"[^"]+",\s*src:\s*"([^"]+)"', text)


def read(path):
    raw = subprocess.run(
        ["ffmpeg", "-v", "quiet", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    return np.frombuffer(raw, np.float32)


def bands(x):
    n = len(x) // HOP
    frames = x[: n * HOP].reshape(n, HOP) * np.hanning(HOP)
    spectrum = np.abs(np.fft.rfft(frames, axis=1))
    freqs = np.fft.rfftfreq(HOP, 1 / SR)

    def band(lo, hi):
        sel = (freqs >= lo) & (freqs < hi)
        return np.sqrt((spectrum[:, sel] ** 2).mean(1))

    return band(20, 200), band(200, 2000), band(2000, 10000)


def scaled(a):
    a = np.clip(a / max(np.percentile(a, 98), 1e-9), 0, 1)
    a = np.convolve(a, np.ones(4) / 4, "same")  # half a second
    return np.round(a * 255).astype(np.uint8)


def sections(low, mid, high):
    feat = np.log1p(np.stack([low, mid, high], 1) * 20)
    k = 2 * RATE
    n = len(feat)
    novelty = np.zeros(n)
    for i in range(k, n - k):
        novelty[i] = np.linalg.norm(feat[i : i + k].mean(0) - feat[i - k : i].mean(0))
    found = []
    for i in np.argsort(-novelty):
        if novelty[i] < novelty.max() * 0.35:
            break
        if all(abs(i - p) > 8 * RATE for p in found):
            found.append(i)
    return sorted(round(p / RATE, 1) for p in found)


def main():
    lines = [
        "// Written by scripts/visualizer-songs.py. Do not edit by hand.",
        "// Each song's loudness in the low, middle and high end, eight readings a",
        "// second, 0 to 255, base64; and the times in seconds where its sections change.",
        "",
        "export interface SongData {",
        "  duration: number;",
        "  sections: number[];",
        "  low: string;",
        "  mid: string;",
        "  high: string;",
        "}",
        "",
        "export const RATE = %d;" % RATE,
        "",
        "export const SONGS: Record<string, SongData> = {",
    ]
    for title, src in tracks():
        x = read(os.path.join(ROOT, "public", src.lstrip("/")))
        low, mid, high = bands(x)
        enc = lambda a: base64.b64encode(scaled(a).tobytes()).decode()
        lines.append("  %s: {" % json.dumps(title))
        lines.append("    duration: %.2f," % (len(x) / SR))
        lines.append("    sections: [%s]," % ", ".join(str(s) for s in sections(low, mid, high)))
        for name, a in (("low", low), ("mid", mid), ("high", high)):
            lines.append("    %s: '%s'," % (name, enc(a)))
        lines.append("  },")
        print(title)
    lines.append("};")
    open(OUT, "w").write("\n".join(lines) + "\n")


if __name__ == "__main__":
    main()
