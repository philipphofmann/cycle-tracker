# Brand assets

The mark is an orbit. A flat satin ring stands for the cycle. One bloom bead on the ring marks the current day. The ring runs from pearl at the upper left to iris at the lower right. The mark sits on the plum night background with a soft bloom field and a soft iris field. The mark has no letters, so it survives a name change.

The depth follows the rustyex icon. The shapes are shallow extrusions with a small bevel, a satin surface and a short soft shadow. The mark looks flat at first glance. The first version was a glossy glass tube and looked too three-dimensional.

## Files

| File | Use |
|---|---|
| `app-icon.png` | 1024 px master render of the orbit concept. The background fills the full square. |
| `app-icon-maskable.png` | 1024 px master with the mark at scale 0.9. The mark stays inside the safe zone of 80 percent. |
| `source/mark.html` | three.js scene that renders the icon. Its header comment holds the render command. |
| `source/concepts.js` | Geometry for the three concepts, orbit, crescent and arc. The scene reads it. |
| `../../public/favicon.svg` | Flat mark for small sizes. The ring is thicker, has one solid color and the bead has a dark outline. |
| `../../public/icons/icon-192.png` | PWA icon, 192 px. |
| `../../public/icons/icon-512.png` | PWA icon, 512 px. |
| `../../public/icons/icon-512-maskable.png` | Maskable PWA icon, 512 px. |
| `../../public/icons/apple-touch-icon.png` | iOS home screen icon, 180 px, opaque. |

`source/mark.html` loads three.js from a CDN. Only this render file may do that. The app never loads it and the file is not part of the build.

## Concepts

| Name | Idea | Verdict |
|---|---|---|
| `orbit` | Closed ring with one bead at the upper right. | Chosen. It is discreet on a home screen and reads at 16 px. |
| `crescent` | Ring with an off-center hole and a drop inside. | Strong at small sizes. The drop is a common sign for period apps. |
| `arc` | Open ring with a drop in the middle. | The open ring looks like a loading spinner. |

## Regenerate the icons

Run the commands from the repository root. Chrome needs network access for the CDN.

1. Set the Chrome flags.

```sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
SRC="file://$PWD/docs/brand/source/mark.html"
set -- --headless=new --enable-unsafe-swiftshader --use-angle=swiftshader --hide-scrollbars --force-device-scale-factor=1 --allow-file-access-from-files --user-data-dir=/tmp/cycle-icon-chrome --virtual-time-budget=20000 --window-size=1024,1024
```

2. Render the master and the maskable master.

```sh
"$CHROME" "$@" --screenshot=docs/brand/app-icon.png "$SRC?c=orbit&size=1024"
"$CHROME" "$@" --screenshot=docs/brand/app-icon-maskable.png "$SRC?c=orbit&size=1024&scale=0.9"
```

3. Resize with ImageMagick and remove the alpha channel.

```sh
for job in app-icon:512:icon-512 app-icon:192:icon-192 app-icon:180:apple-touch-icon app-icon-maskable:512:icon-512-maskable; do
  src=${job%%:*}; rest=${job#*:}; px=${rest%%:*}; out=${rest#*:}
  magick "docs/brand/$src.png" -background '#170d22' -alpha remove -alpha off -filter Lanczos -resize "${px}x${px}" -strip "public/icons/$out.png"
done
```

4. Check the result.

```sh
magick identify -format '%f %wx%h opaque=%[opaque]\n' public/icons/*.png
```

To render another concept, set `c=crescent` or `c=arc` in the URL.

The URL parameter `v` sets the depth. `v=a` is the default and the flattest. `v=b` has a softer bevel and a pillow bead. `v=c` has a wide bevel and a low dome bead.

## Edit the favicon

`public/favicon.svg` is written by hand. It uses the ring center, the ring radius and the bead position of `orbit` in `source/concepts.js`. Change both files together. Keep the SVG free of filters, text and external references.

## Usage

Keep the bead at the upper right. A bead at the lower right turns the ring into a Q. Do not open the ring on the right side, because that reads as a C. Use one bead only. Do not add petals or a red disc, so the mark stays clear of the Clue logo.
