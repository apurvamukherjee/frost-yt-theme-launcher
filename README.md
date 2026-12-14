<div align="center">

<img src="public/icons/icon-128.png" width="96" height="96" alt="Frost icon">

# Frost for YouTube Music

**Frosted glass, album-art colour and a floating dock for music.youtube.com.**
A Chrome extension that makes YouTube Music feel like a native macOS music app.

[Download the latest release](https://github.com/apurvamukherjee/frost-yt-theme-launcher/releases/latest) · [Install](#install) · [Features](#features) · [Privacy](#privacy)

</div>

<br>

![Frost's full-screen player: the cover sits on a blurred copy of itself, with the queue in a glass panel and the floating dock below](docs/screenshots/player.jpg)

## Why Frost

YouTube Music is a great library wrapped in a flat, black web page. Frost keeps every control YouTube Music already has and changes how it looks: the page takes its colours from the song that's playing, panels turn to frosted glass, and the player bar becomes a dock that floats above the page.

Nothing is replaced. Play, pause, skip, seek, like and volume are YouTube Music's own buttons with Frost's styling on top, so they behave exactly as they always have.

## Features

### A dock, not a bar

![The floating glass dock with a round play button, a thin progress line and the track in the middle](docs/screenshots/dock.png)

The player bar lifts off the bottom edge into a rounded glass dock. It has a solid round play button, a thin progress line that shows its handle when you point at it, quiet icon buttons and tabular time that doesn't jitter.

### A full-screen player that matches the song

The now-playing page sits on a blurred copy of the album art. The cover gets soft corners and a glow in its own colour, the Song and Video switch becomes a segmented control, and Up next, Lyrics and Related share one glass card with large, easy-to-read lyrics.

### Six themes

![The six themes side by side: Cover, macOS Dark, Nocturne, Ember, Tidepool and Aurora](docs/screenshots/themes.jpg)

| Theme | What it looks like |
| --- | --- |
| **Cover** (default) | Takes its colours from the song that's playing and changes with every track |
| **macOS Dark** | Graphite window and system blue |
| **Nocturne** | Ink-blue night with a periwinkle accent |
| **Ember** | Oxblood and amber, like a valve amp warming up |
| **Tidepool** | Deep teal with sea-glass highlights |
| **Aurora** | Plum dusk with a violet glow |

Every theme can take one of the eight macOS accent colours instead of its own.

### 3D covers

![A row of album covers, one tilting toward the pointer](docs/screenshots/covers-3d.png)

Album and playlist cards tilt toward your pointer with a light glare. Choose Flat to keep them still, or Vinyl to have a record slide out of the sleeve in the Listening Room.

### The Listening Room

![The Listening Room: a cover flow of the queue with the current song in front and a glass control panel below](docs/screenshots/listening-room.jpg)

A distraction-free view of what's playing, with the queue laid out as a cover flow around the current song. Open it with the button in the dock or <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd> (<kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>L</kbd> on a Mac).

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Play or pause |
| <kbd>←</kbd> / <kbd>→</kbd> | Previous or next track |
| <kbd>Esc</kbd> | Close |

### Settings

Everything is set from the Frost button in Chrome's toolbar and saved with Chrome sync, so your setup follows you to your other computers.

- **Theme and accent:** any of the six themes, with its own accent or a macOS one.
- **Glass:** Regular (blurred and tinted so text stays readable), Clear (lighter, more of the art shows through) or Off.
- **Covers:** 3D, Flat or Vinyl.
- **Type:** System (San Francisco on a Mac, Segoe on Windows), Editorial (Fraunces and Figtree) or YouTube's own.
- **Album backdrop:** on or off, with a strength slider.
- **Motion:** gentle fades between pages, or none.
- **Hide upgrade prompts:** removes the Premium banners and links.
- **Turn Frost off** at any time without removing it.

## Install

Frost isn't on the Chrome Web Store yet, so you load it yourself. It takes about a minute.

1. Download `frost-1.1.0.zip` from the [latest release](https://github.com/apurvamukherjee/frost-yt-theme-launcher/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped `frost` folder.
4. Reload any open YouTube Music tab.

To update, remove the old Frost from `chrome://extensions` and load the new folder the same way. Frost needs Chrome 116 or later.

## Privacy

Frost runs only on music.youtube.com and doesn't collect, send or store anything about you.

- **Settings** are kept in Chrome sync storage, inside your own Chrome profile.
- **Album art** is read by the extension's background worker, without cookies, to pick the Cover theme's colours. That's why Frost asks for access to Google's image servers (`googleusercontent.com`, `ggpht.com`, `ytimg.com`).
- **No analytics, no tracking, no remote code.** The only other permission is `storage`.

## Build it yourself

You'll need Node 22 or later.

```sh
npm install
npm run check   # typecheck, unit tests and build
```

The build writes the unpacked extension to `dist/frost` and a zip to `dist/frost-<version>.zip`.

| Folder | What's in it |
| --- | --- |
| `src/content` | The page styling, the Listening Room and the 3D tilt |
| `src/popup` | The settings popup |
| `src/background` | Reads album art colours for the Cover theme |
| `src/shared` | Themes, colour maths and settings |

## Credits

Fraunces and Figtree are bundled under the SIL Open Font License, and their licence files ship in `fonts/`. Frost isn't affiliated with or endorsed by YouTube or Google. Album artwork in the screenshots belongs to its owners.
