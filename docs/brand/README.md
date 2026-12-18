# Brand assets

The app is called Ovavis, from Latin ova and vis, eggs and force. The mark spells the start of the name. A satin ring is the O and stands for the cycle. A bloom V is set flush into a cut at the top of the ring. The V stays inside the outer circle, so the outline of the mark stays round. The ring runs from pearl at the upper left to iris at the lower right. The mark sits on the plum night background with a soft bloom field and a soft iris field.

The depth follows the rustyex icon. The shapes are shallow extrusions with a small bevel, a satin surface and a short soft shadow. The cut is real, so the background shows through the gap and the cut ends of the ring have the same bevel as the rest.

## Files

| File | Use |
|---|---|
| `app-icon.png` | 1024 px master render of the inlay concept. The background fills the full square. |
| `app-icon-maskable.png` | 1024 px master with the mark at scale 0.9. The mark stays inside the safe zone of 80 percent. |
| `ovavis_lockup.svg` | Icon and wordmark for light backgrounds. The README uses it. |
| `ovavis_lockup_dark.svg` | Icon and wordmark for dark backgrounds. |
| `source/mark.html` | three.js scene that renders the icon. Its header comment holds the render command. |
| `source/concepts.js` | Geometry for the concepts. The scene and the favicon script read it. |
| `source/favicon.cjs` | Script that writes the flat favicon from the inlay geometry. |
| `../../public/favicon.svg` | Flat mark for small sizes. |
| `../../public/icons/icon-192.png` | PWA icon, 192 px. |
| `../../public/icons/icon-512.png` | PWA icon, 512 px. |
| `../../public/icons/icon-512-maskable.png` | Maskable PWA icon, 512 px. |
| `../../public/icons/apple-touch-icon.png` | iOS home screen icon, 180 px, opaque. |

`source/mark.html` loads three.js from a CDN. Only this render file may do that. The app never loads it and the file is not part of the build.

## Concepts

| Name | Idea | Verdict |
|---|---|---|
| `inlay` | Ring with a bloom V set flush into a cut at the top. | Chosen. The outline stays round and calm. |
| `inlayFold` | The inlay with a light left arm and a deep right arm, like a folded ribbon. | Kept as an option. |
| `crown` | The V rises well above the ring and passes through the cut. | The first V idea. It looked less calm than the inlay. |
| `ribbon` | The V rises a little above the ring. Each arm ends square to its own direction. | Kept as an option. |
| `orbit` | Closed ring with one bead at the upper right. | The icon before the name Ovavis. It has no letters. |

Rejected ideas:

- A V inside the ring looks like the VW logo.
- A V laid flat on top of an uncut ring looks like a sticker.
- A dark painted outline around the V also looks like a sticker.
- A V with a thick and a thin arm, like a serif letter, looks broken at small sizes. It also clashes with the Geist type.
- A ring whose top folds down into a V looks like a cat head.

## Regenerate the icons

Run the commands from the repository root. Chrome needs network access for the CDN.

1. Set the Chrome flags.

```sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SRC="file://$PWD/docs/brand/source/mark.html"
set -- --headless=new --enable-unsafe-swiftshader --use-angle=swiftshader --hide-scrollbars --force-device-scale-factor=1 --allow-file-access-from-files --user-data-dir=/tmp/ovavis-icon-chrome --virtual-time-budget=20000 --window-size=1024,1024
```

2. Render the master and the maskable master.

```sh
"$CHROME" "$@" --screenshot=docs/brand/app-icon.png "$SRC?c=inlay&size=1024"
"$CHROME" "$@" --screenshot=docs/brand/app-icon-maskable.png "$SRC?c=inlay&size=1024&scale=0.9"
```

3. Resize with ImageMagick and remove the alpha channel.

```sh
for job in app-icon:512:icon-512 app-icon:192:icon-192 app-icon:180:apple-touch-icon app-icon-maskable:512:icon-512-maskable; do
  src=${job%%:*}; rest=${job#*:}; px=${rest%%:*}; out=${rest#*:}
  magick "docs/brand/$src.png" -background '#170d22' -alpha remove -alpha off -filter Lanczos -resize "${px}x${px}" -strip "public/icons/$out.png"
done
```

4. Write the favicon.

```sh
node docs/brand/source/favicon.cjs public/favicon.svg
```

5. Check the result.

```sh
magick identify -format '%f %wx%h opaque=%[opaque]\n' public/icons/*.png
```

To render another concept, set `c` in the URL, for example `c=ribbon`.

The URL parameter `v` sets the depth. `v=a` is the default and the flattest. `v=b` has a softer bevel. `v=c` has a wide bevel.

## Lockups

The lockup is the app icon next to the word "Ovavis". The icon is a 256 px copy of `app-icon.png`, embedded as base64 with rounded corners. The word is set in Geist SemiBold at weight 600 and converted to paths, so GitHub shows it without the font. The ink is #16201B on light backgrounds and #F4F2F7 on dark backgrounds.

To change the word, instantiate the variable font from `@fontsource-variable/geist` at weight 600 with fontTools. Draw each glyph with `SVGPathPen` and replace the path in both SVG files.

## Edit the favicon

`public/favicon.svg` comes from `source/favicon.cjs`. Do not edit the SVG by hand. Change the numbers at the top of the script and run it again. The favicon differs from the app icon so that it reads at 16 px. The ring is thicker, and the V and the gap are wider. Keep the SVG free of filters, text and external references.

## Usage

Keep the V at the top and pointing down. A tilted V reads as a check mark. Keep the V inside the outer circle. Use one bloom accent only. Do not add petals or a red disc, so the mark stays clear of the Clue logo.
