# Frost for YouTube Music

A Chrome extension that restyles music.youtube.com to feel like a native macOS music app: frosted glass, a floating player dock, themes that follow the album art, and 3D covers.

## Features

- **Themes:** Cover (colours taken from the song that is playing), macOS Dark, Nocturne, Ember, Tidepool and Aurora, each with an optional macOS accent colour.
- **Glass:** Off, Regular (blurred and tinted for legibility) or Clear (lighter, for when you want the art to show through).
- **Player dock:** the bottom bar floats as a rounded glass dock with a solid round play button, a thin progress line that thickens on hover, and tabular time.
- **Full-screen player:** the page sits on a blurred copy of the album art, the cover gets rounded corners, a glow in the accent colour and a soft reflection, and the Up next / Lyrics / Related panel becomes a glass card with segmented tabs.
- **Covers:** Flat, 3D (cards tilt toward the pointer with a light glare) or Vinyl.
- **Listening Room:** a full-screen view with a cover flow of the queue, an optional spinning record and a ring visualizer. Open it with the button in the player bar or ⌥⇧L (Alt+Shift+L). Space plays or pauses, ← and → change track, Esc closes.
- **Extras:** album backdrop with adjustable strength, a small visualizer above the dock, smooth motion, and an option to hide upgrade prompts.

Everything is set from the toolbar popup and saved with Chrome sync.

## Install (load unpacked)

1. Unzip `frost-1.0.0.zip` (or run `npm run build` and use `dist/frost`).
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and pick the unzipped `frost` folder.
4. Reload any open YouTube Music tab.

## Development

```sh
npm install
npm run check   # typecheck, unit tests and build
```

The build writes `dist/frost` and `dist/frost-<version>.zip`.

## Fonts

Fraunces and Figtree are bundled under the SIL Open Font License; their licence files ship in `fonts/`.
