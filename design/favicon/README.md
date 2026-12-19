# Favicon

The cube from the hero, seen from above, with the middle cell of its top face lit in amber. Same colors as the site: `--bg` #050506, `--text` #ececee, `--amber` #ffd166.

Two drawings, because a 16px tab and a 512px home screen icon can't be the same picture:

- `tab-icon.svg`: the tab icon. Drawn on a 16-unit grid with 2:1 diagonals and every line on a pixel center, so it stays sharp at 16 and 32. Served as `public/images/icon.svg`.
- `tab-icon-16.png`: the same icon drawn by hand pixel by pixel for the 16px size, where any rasterizer blurs the diagonals.
- `app-icon.svg`: the home screen icon. Adds the lattice lines on each face, the corner markers and the cross-mark field. Full bleed with the cube inside the maskable safe zone, so iOS and Android can crop it.

| File | From |
| --- | --- |
| `src/app/favicon.ico`, `public/images/favicon.ico` | 16 from `tab-icon-16.png`, 32 and 48 from `tab-icon.svg` |
| `public/images/favicon-16x16.png` | `tab-icon-16.png` |
| `public/images/favicon-32x32.png` | `tab-icon.svg` at 32 |
| `public/images/apple-touch-icon.png` | `app-icon.svg` at 180, alpha removed |
| `public/images/android-chrome-192x192.png`, `-512x512.png` | `app-icon.svg` |

To redo the PNGs, render the SVGs with sharp (already in `node_modules` through Next), then pack the ICO with ImageMagick:

```sh
render() { node -e "require('sharp')('$1',{density:2048}).resize($2,$2).png().toFile('$3')"; }
render design/favicon/app-icon.svg 512 public/images/android-chrome-512x512.png
render design/favicon/app-icon.svg 192 public/images/android-chrome-192x192.png
render design/favicon/app-icon.svg 180 /tmp/apple.png && convert /tmp/apple.png -alpha remove -alpha off public/images/apple-touch-icon.png
render design/favicon/tab-icon.svg 32 public/images/favicon-32x32.png
render design/favicon/tab-icon.svg 48 /tmp/tab-48.png
cp design/favicon/tab-icon-16.png public/images/favicon-16x16.png
convert design/favicon/tab-icon-16.png public/images/favicon-32x32.png /tmp/tab-48.png src/app/favicon.ico
cp src/app/favicon.ico public/images/favicon.ico
```
