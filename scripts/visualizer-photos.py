#!/usr/bin/env python3
"""
Turns photos into scenes for the music visualizer.

For each photo it writes, into public/visualizer/:
  <id>.webp        the photo, at most 2048px on its long side, with every bit
                   of metadata (GPS, camera, dates) left behind
  <id>-depth.png   how near each part of the photo is, white for near and
                   black for far, at most 1024px on its long side
and adds the scene to public/visualizer/scenes.json, replacing one with the
same id.

The depth comes from Depth Anything V2 Small, run locally from its ONNX
export (Apache-2.0). Nothing is uploaded anywhere.

    pip install onnxruntime pillow numpy
    python3 scripts/visualizer-photos.py --model depth_anything_v2_vits.onnx \
        photos/*.jpg

Options per photo go after its path, separated by colons:
    street.jpg:id=street:credit=Photo by Mitchell
"""

import argparse
import json
import os
import sys

import numpy as np
from PIL import Image, ImageFilter, ImageOps

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "visualizer")
PHOTO_MAX = 2048
DEPTH_MAX = 1024
SIDE = 518  # the model's input size
MEAN = np.array([0.485, 0.456, 0.406], dtype=np.float32)
STD = np.array([0.229, 0.224, 0.225], dtype=np.float32)


def fit(im: Image.Image, longest: int) -> Image.Image:
    scale = min(1.0, longest / max(im.size))
    if scale == 1.0:
        return im
    return im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)


def disparity(session, im: Image.Image) -> np.ndarray:
    """Relative nearness, 0 far to 1 near, the size of `im`."""
    x = np.asarray(im.resize((SIDE, SIDE), Image.BICUBIC), dtype=np.float32) / 255.0
    x = ((x - MEAN) / STD).transpose(2, 0, 1)[None]
    name = session.get_inputs()[0].name
    d = session.run(None, {name: x})[0][0]
    d = np.asarray(Image.fromarray(d.astype(np.float32)).resize(im.size, Image.BICUBIC))
    low, high = np.percentile(d, [1, 99.5])
    return np.clip((d - low) / max(high - low, 1e-6), 0, 1)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--model", required=True, help="path to depth_anything_v2_vits.onnx")
    parser.add_argument("photos", nargs="+")
    args = parser.parse_args()

    import onnxruntime as ort

    session = ort.InferenceSession(args.model, providers=["CPUExecutionProvider"])
    os.makedirs(OUT, exist_ok=True)
    manifest_path = os.path.join(OUT, "scenes.json")
    scenes = []
    if os.path.exists(manifest_path):
        with open(manifest_path) as f:
            scenes = json.load(f).get("scenes", [])

    for spec in args.photos:
        path, *opts = spec.split(":")
        options = dict(o.split("=", 1) for o in opts)
        sid = options.get("id") or os.path.splitext(os.path.basename(path))[0].lower().replace(" ", "-")

        # Turn it the right way up, then drop everything but the pixels.
        im = ImageOps.exif_transpose(Image.open(path)).convert("RGB")
        im = Image.frombytes("RGB", im.size, im.tobytes())
        photo = fit(im, PHOTO_MAX)
        photo.save(os.path.join(OUT, f"{sid}.webp"), "WEBP", quality=82, method=6)

        d = disparity(session, fit(im, DEPTH_MAX))
        depth = Image.fromarray((d * 255).round().astype(np.uint8), "L")
        # Grow the near things a few pixels into what is behind them, so that
        # when the camera moves the stretch at an edge is drawn in the colours
        # of the background and not smeared off the subject.
        depth = depth.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.2))
        depth.save(os.path.join(OUT, f"{sid}-depth.png"), optimize=True)

        entry = {
            "id": sid,
            "image": f"/visualizer/{sid}.webp",
            "depth": f"/visualizer/{sid}-depth.png",
            "width": photo.width,
            "height": photo.height,
        }
        if "credit" in options:
            entry["credit"] = options["credit"]
        scenes = [s for s in scenes if s["id"] != sid] + [entry]
        print(f"{sid}: {photo.width}x{photo.height}", file=sys.stderr)

    with open(manifest_path, "w") as f:
        json.dump({"scenes": scenes}, f, indent=2)
        f.write("\n")


if __name__ == "__main__":
    main()
