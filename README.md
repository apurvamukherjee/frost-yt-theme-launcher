<div align="center">

<img src="public/icons/icon-128.png" width="96" height="96" alt="Frost icon">

# Frost for YouTube Music

**Frosted glass, album-art colour, synced lyrics and a floating mini player for music.youtube.com.**
A Chrome extension that makes YouTube Music feel like a native macOS music app.

by [Apurva](https://github.com/apurvamukherjee)

[Download the latest release](https://github.com/apurvamukherjee/frost-yt-theme-launcher/releases/latest) · [Install](#install) · [Features](#features) · [Privacy](#privacy)

</div>

<br>

![Frost's full-screen player: the cover sits on a blurred copy of itself, with the queue in a glass panel and the floating dock below](docs/screenshots/player.jpg)

## Why Frost

YouTube Music is a great library wrapped in a flat, black web page. Frost keeps every control YouTube Music already has and changes how it looks: the page takes its colours from the song that's playing, panels turn to frosted glass, the blurred cover drifts slowly behind everything, and the player bar becomes a dock that floats above the page.

Nothing is replaced. Play, pause, skip, seek, like and volume are YouTube Music's own buttons with Frost's styling on top, so they behave exactly as they always have.

## Features

### A dock, not a bar

![The floating glass dock with a round play button, a thin progress line and the track in the middle](docs/screenshots/dock.png)

The player bar lifts off the bottom edge into a rounded glass dock. It has a solid round play button, a thin progress line that shows its handle when you point at it, quiet icon buttons and tabular time that doesn't jitter. The line being sung floats just above it (click it for the full lyrics), and pointing at the next button shows the song that plays next.

### A full-screen player that matches the song

The now-playing page sits on a blurred copy of the album art. The cover gets soft corners and a glow in its own colour, the Song and Video switch becomes a segmented control, and Up next, Lyrics and Related share one glass card with large, easy-to-read lyrics.

### Six themes, dark or light

![The six themes side by side: Cover, macOS Dark, Nocturne, Ember, Tidepool and Aurora](docs/screenshots/themes.jpg)

| Theme | What it looks like |
| --- | --- |
| **Cover** (default) | Takes its colours from the song that's playing and changes with every track |
| **macOS** | The system window and system blue |
| **Nocturne** | Ink-blue night with a periwinkle accent |
| **Ember** | Oxblood and amber, like a valve amp warming up |
| **Tidepool** | Deep teal with sea-glass highlights |
| **Aurora** | Plum dusk with a violet glow |

Every theme comes in dark and light, or **Auto** to follow your Mac's appearance, and can take one of the eight macOS accent colours instead of its own.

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
| <kbd>L</kbd> | Lyrics mode: the cover beside synced lyrics |

Turn on **Visualizer** in the settings for bars that move with the music behind the cover, in the song's accent colour. It routes YouTube Music's audio through the browser's Web Audio, so it stays off until you choose it.
| <kbd>Esc</kbd> | Close |

### Synced lyrics

Lyrics follow the song line by line, in the manner of Apple Music: the line being sung is bright, the rest soften and blur with distance, and clicking a line jumps there. They come from [LRCLIB](https://lrclib.net), a free, open lyrics library, so they work without Premium. They appear in YouTube Music's Lyrics tab when Frost finds them (your own lyrics stay when it doesn't), and in the Listening Room's lyrics mode: press <kbd>L</kbd> there, or use the lyrics button in the dock. Frost only shows lyrics it can match to the song's artist and length, so a near-miss shows nothing rather than another song's words.

### Mini player

A small window that stays on top of everything else, with the cover, the current lyric line, a seek bar and the controls. Make it tall for a big cover, or short and wide for a strip. Open it with the button in the dock or <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>M</kbd> (<kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>M</kbd>). Chrome only opens it from a click or key press on the YouTube Music page.

### Control it from anywhere

- **The toolbar popup** has play, pause, skip, like and a seek bar for the song playing, without switching tabs.
- **Keyboard shortcuts** that work even while Chrome is in the background:

| Shortcut (Mac) | Shortcut (Windows, Linux) | Action |
| --- | --- | --- |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>8</kbd> | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>8</kbd> | Play or pause |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>7</kbd> | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>7</kbd> | Previous track |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>9</kbd> | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>9</kbd> | Next track |

Like has no key until you give it one. Change any of them at `chrome://extensions/shortcuts` (the popup links there).

### Song notifications

Turn them on and each new song shows as a system notification with its cover, but only while YouTube Music is in the background. Click it to bring YouTube Music forward, or press Next to skip.

### Frost Replay

Your own listening stats for the last 7 or 30 days: minutes, plays, your day streak, top songs and top artists. Open it from the popup. **Download share image** makes a card in your theme's colours with your top artist and songs, ready to post. A song counts once you've heard half of it or four minutes of it (the rule Last.fm uses), and history older than about 13 months is dropped.

### Sleep timer

From the popup, pause the music in 15, 30, 45 or 60 minutes, or when the song playing ends. It fades out over the last few seconds instead of cutting off, and a moon in the dock shows the time left. Click it to cancel.

### Settings

Everything is set from the Frost button in Chrome's toolbar and saved with Chrome sync, so your setup follows you to your other computers.

- **Theme and accent:** any of the six themes, with its own accent or a macOS one.
- **Appearance:** Dark, Light or Auto.
- **Glass:** Regular (blurred and tinted so text stays readable), Clear (lighter, more of the art shows through) or Off.
- **Covers:** 3D, Flat or Vinyl.
- **Type:** System (San Francisco on a Mac, Segoe on Windows), Editorial (Fraunces and Figtree) or YouTube's own.
- **Album backdrop:** on or off, with a strength slider.
- **Motion:** gentle fades between pages, or none.
- **Hide upgrade prompts:** removes the Premium banners and links.
- **Synced lyrics, Visualizer, Song notifications, Listening history:** each on or off.
- **Turn Frost off** at any time without removing it.

## Install

Frost isn't on the Chrome Web Store yet, so you load it yourself. It takes about a minute.

1. Download the `frost-*.zip` file from the [latest release](https://github.com/apurvamukherjee/frost-yt-theme-launcher/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder (the one with `manifest.json` in it).
4. Reload any open YouTube Music tab.

To update, remove the old Frost from `chrome://extensions` and load the new folder the same way. Frost needs Chrome 116 or later.

## Privacy

Frost runs only on music.youtube.com and doesn't collect or store anything about you. The one thing it sends anywhere is the title, artist and length of the song playing, to LRCLIB to find its lyrics, and only while Synced lyrics is on.

- **Settings** are kept in Chrome sync storage, inside your own Chrome profile.
- **Album art** is read by the extension's background worker, without cookies, to pick the Cover theme's colours. That's why Frost asks for access to Google's image servers (`googleusercontent.com`, `ggpht.com`, `ytimg.com`).
- **Lyrics** are looked up on `lrclib.net` with the song's title, artist and length. No cookies or account go with the request. Turn Synced lyrics off and nothing is sent.
- **Listening history** for Replay (song, artist, cover link, seconds listened, time) is kept in Chrome's local storage on this computer. It isn't synced or sent anywhere. Clear it from the Replay page, or turn it off in the settings. Frost asks for `unlimitedStorage` so a year of history doesn't hit Chrome's 10 MB limit; it shows no extra warning when you install.
- **Notifications** permission is for the optional song notifications; they stay off until you turn them on.
- **No analytics, no tracking, no remote code.** The only other permission is `storage`, for settings and history.

## Build it yourself

You'll need Node 22 or later.

```sh
npm install
npm run check   # typecheck, unit tests and build
```

The build writes the unpacked extension to `dist/frost` and a zip to `dist/frost-<version>.zip`.

| Folder | What's in it |
| --- | --- |
| `src/content` | The page styling, the Listening Room, synced lyrics, the mini player, the sleep timer and the 3D tilt |
| `src/popup` | The settings popup and its player controls |
| `src/replay` | The Replay page and its share image |
| `src/background` | Reads album art colours, looks up lyrics and handles keyboard shortcuts |
| `src/shared` | Themes, colour maths, settings, lyrics parsing and the messages between the parts |

## Credits

Frost is made by [Apurva Mukherjee](https://github.com/apurvamukherjee).

Fraunces and Figtree are bundled under the SIL Open Font License, and their licence files ship in `fonts/`. Frost isn't affiliated with or endorsed by YouTube or Google. Album artwork in the screenshots belongs to its owners.
