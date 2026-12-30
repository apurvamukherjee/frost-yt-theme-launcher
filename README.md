<div align="center">

<img src="public/icons/icon-128.png" width="96" height="96" alt="Frost icon">

# Frost for YouTube Music

**Frosted glass, album-art colour, lyrics that light up letter by letter, a visualizer made from the cover, and a Listening Room for music.youtube.com.**
A Chrome extension that makes YouTube Music feel like a native macOS music app.

by [Apurva](https://github.com/apurvamukherjee)

[Download the latest release](https://github.com/apurvamukherjee/frost-yt-theme-launcher/releases/latest) · [Install](#install) · [Features](#features) · [Privacy](#privacy)

</div>

<br>

![The Listening Room: a cover flow of the queue, the line being sung under it lit up to the letter being sung, and a glass control panel](docs/screenshots/listening-room.jpg)

## Why Frost

YouTube Music is a great library wrapped in a flat, black web page. Frost keeps every control YouTube Music already has and changes how it looks: the page takes its colours from the song that's playing, panels turn to frosted glass, the blurred cover drifts slowly behind everything, and the player bar becomes a dock that floats above the page.

Nothing is replaced. Play, pause, skip, seek, like and volume are YouTube Music's own buttons with Frost's styling on top, so they behave exactly as they always have.

## Features

### A dock, not a bar

![The floating glass dock with a round play button, a thin progress line and the track in the middle](docs/screenshots/dock.png)

The player bar lifts off the bottom edge into a rounded glass dock. It has a solid round play button, a thin progress line that shows its handle when you point at it, quiet icon buttons and tabular time that doesn't jitter. The line being sung floats just above it (click it for the full lyrics), and pointing at the next button shows the song that plays next.

### A full-screen player that matches the song

![Frost's full-screen player: the cover sits on a blurred copy of itself, with lyrics in a glass panel and the floating dock below](docs/screenshots/player.jpg)

The now-playing page sits on a blurred copy of the album art. The cover gets soft corners and a glow in its own colour, the Song and Video switch becomes a segmented control, and Up next, Lyrics and Related share one glass card with large, easy-to-read lyrics.

### Eight themes, dark or light

![Six of the themes side by side: Cover, macOS Dark, Nocturne, Ember, Tidepool and Aurora](docs/screenshots/themes.jpg)

| Theme | What it looks like |
| --- | --- |
| **Cover** (default) | Takes its colours from the song that's playing and changes with every track |
| **macOS** | The system window and system blue |
| **Nocturne** | Ink-blue night with a periwinkle accent |
| **Ember** | Oxblood and amber, like a valve amp warming up |
| **Tidepool** | Deep teal with sea-glass highlights |
| **Aurora** | Plum dusk with a violet glow |
| **Onyx** | True black, for OLED screens and dark rooms |
| **Yours** | Your own background and accent, picked with three sliders. Text stays readable whatever you choose |

Every theme comes in dark and light, or **Auto** to follow your computer's appearance, and can take one of the eight macOS accent colours instead of its own.

![The Listening Room in light mode beside an album page in Onyx](docs/screenshots/light-and-onyx.jpg)

### 3D covers

![A row of album covers, one tilting toward the pointer](docs/screenshots/covers-3d.png)

Album and playlist cards tilt toward your pointer with a light glare. Choose Flat to keep them still, or Vinyl to have a record slide out of the sleeve in the Listening Room.

### The Listening Room

A distraction-free view of what's playing, with the queue laid out as a cover flow around the current song and the line being sung under it. Covers glide along as songs change, and the controls fade away when you stop moving the mouse. Open and close it with the button in the dock or <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd> (<kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>L</kbd> on a Mac). The keys work from any Chrome tab, and bring YouTube Music forward with the Room open.

![The Listening Room's controls: a solid white play button, the time and the lyric at a point on the seek bar, repeat a section, speed, lyrics, Up next and full screen](docs/screenshots/room-controls.jpg)

The buttons are flat black and white in every theme, white on dark and black on light, and they answer every press with movement: play melts into pause, the skip arrows run along, a like throws sparks, the speed rolls to its new value, and a tool fills in solid while it's on. Hold the pointer over the seek bar to see the time and the words at that point before you go there.

Press <kbd>I</kbd>, or the **i** button at the top right, for every shortcut Frost has.

![The shortcut list](docs/screenshots/shortcuts.jpg)

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Play or pause |
| <kbd>←</kbd> / <kbd>→</kbd> | Previous or next track |
| <kbd>Shift</kbd> + <kbd>←</kbd> / <kbd>→</kbd> | Back or forward 5 seconds |
| <kbd>L</kbd> | Lyrics mode: the cover beside the whole song's words |
| <kbd>Q</kbd> | Up next: the queue with its length, click a song to play it |
| <kbd>F</kbd> | Full screen. The display stays awake while music plays |
| <kbd>I</kbd> | Every shortcut |
| <kbd>Esc</kbd> | Close |

### Visualizer

![The six looks of the visualizer in the Listening Room, each made from the cover of the song playing: Ink, Pool, Dust, Silk, Reeded and Drift](docs/screenshots/visualizer.jpg)

Turn on **Visualizer** in the settings and the cover itself moves with the music: as **Ink**, **Pool**, **Dust**, **Silk**, **Reeded** glass or a slow **Drift** of its colours. Pick one look for the Listening Room and another for behind the app, or turn either off, and set how strongly it reacts.

![An album page in YouTube Music with the Ink look behind it: the album's own cover, turned to liquid](docs/screenshots/visualizer-app.jpg)

It calms down in quiet passages, settles when you pause, and stays off if your system asks for reduced motion. It routes YouTube Music's audio through the browser's Web Audio, so it stays off until you choose it.

### Command bar

![The command bar over the Explore page: play, next song, like, the Listening Room, lyrics, the mini player, Replay and the songs up next](docs/screenshots/command-bar.jpg)

Press <kbd>⌘</kbd> <kbd>K</kbd> (<kbd>Ctrl</kbd> + <kbd>K</kbd>) and type a few letters to do anything: jump to a song in the queue, go to one of your playlists, switch theme, change the speed, set the sleep timer, or hand the words to YouTube Music's own search.

### Lyrics that move with the voice

![Lyrics mode in the Listening Room with a Hindi song in English letters: the line is lit up to the letter being sung, and the word just sung is glowing](docs/screenshots/room-lyrics.jpg)

Light runs through each line letter by letter as it's sung, slowly through a held word and fast through a quick one. The letters it passes glow softly and fade again, and the word swells very slightly where it stands. Nothing jumps. Lines glide up on a spring, three dots count down an instrumental break, and lines further away soften and blur.

Many songs in [LRCLIB](https://lrclib.net), the free, open library Frost reads, now have a time for every word, and Frost follows those. For songs that only have a time for each line, it works out the words from their length and the time the song gives each line, so a short line that's drawn out lights up slowly. That's close rather than exact: most words land within half a second of the voice.

You see them in four places: under the covers and in lyrics mode in the Listening Room (press <kbd>L</kbd>), in YouTube Music's own Lyrics tab, on the line above the dock, and in the mini player. All four are drawn from the player's own position, never from a clock of Frost's, so they stay with the song when you jump, pause, change speed, repeat a section or come back to the tab. Click a line to go to it.

**English letters, for every song that has them.** Hindi songs show in Hinglish, the sung words the way people type them, and English songs in English. LRCLIB often has a song several times over, in different scripts and timed in different ways. Frost gathers those versions, keeps the best timing, and puts it to the words someone typed in English letters. When nobody has, it spells Hindi, Marathi, Punjabi, Urdu and many other languages itself, the way fans write them. Only when that can't be done do you see the lyrics in their own script.

They work without Premium. Your own lyrics stay in the Lyrics tab when Frost finds none, and it only shows words it can match to the song's length and its artists or album, so a near-miss shows nothing rather than another song's words. With Reduce motion on, or Motion off in the settings, the words light up without the glow or the swell.

Point at the lyrics for three more tools:

- **Aa** switches between English letters and the song's own script, on songs that have both. Frost can spell Hindi, Marathi, Bengali, Punjabi, Urdu, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam, Korean, kana, Cyrillic and Greek itself, by sound, so an unusual word can come out slightly off. Songs in Chinese characters, Arabic, Persian, Hebrew or Thai show in English letters only when someone has typed them that way.
- **Translate** puts each line in your browser's language, with the translator built into Chrome 138 and later. Chrome downloads a language the first time you use it.
- **− and +** move the lyrics earlier or later when they don't line up. Frost remembers it for that song.

### Learn a part

Press <kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>R</kbd> (<kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>R</kbd>) at the start of a section, again at its end, and it repeats until you press it once more. <kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>,</kbd> and <kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>.</kbd> slow the song down or speed it up, from 0.5× to 2×, without changing its pitch. A small chip in the dock shows either one while it's on. Click it to stop.

### Mini player

![The mini player twice: tall with a big cover, the line being sung and the next one, and as a short, wide strip](docs/screenshots/mini-player.jpg)

A small window that stays on top of everything else, with the cover, the current lyric line, a seek bar and the controls. Make it tall for a big cover, or short and wide for a strip. Open it with the button in the dock or <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>M</kbd> (<kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>M</kbd>). Chrome only opens it from a click or key press on the YouTube Music page.

### Control it from anywhere

![Frost's popup in three colours: themes, your own colours, and the visualizer's six looks](docs/screenshots/popup.jpg)

- **The toolbar popup** has play, pause, skip, like, speed, a sleep timer and a seek bar for the song playing, without switching tabs.
- **Keyboard shortcuts.** The first three work even while Chrome is in the background, the last one from any Chrome tab:

| Shortcut (Mac) | Shortcut (Windows, Linux) | Action |
| --- | --- | --- |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>8</kbd> | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>8</kbd> | Play or pause |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>7</kbd> | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>7</kbd> | Previous track |
| <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>9</kbd> | <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>9</kbd> | Next track |
| <kbd>⌥</kbd> <kbd>⇧</kbd> <kbd>L</kbd> | <kbd>Alt</kbd> + <kbd>Shift</kbd> + <kbd>L</kbd> | Open or close the Listening Room |

Like and repeat a section have no key here until you give them one. Change any of them at `chrome://extensions/shortcuts` (the popup links there).

### Song notifications

Turn them on and each new song shows as a system notification with its cover, but only while YouTube Music is in the background. Click it to bring YouTube Music forward, or press Next to skip.

### Frost Replay

![Frost Replay: minutes, plays and day streak, with charts of minutes a day and when you listen](docs/screenshots/replay.jpg)

Your own listening stats for the last 7 days, 30 days or all time: minutes, how that compares with the week or month before, plays, your day streak, the hours you listen, top songs and top artists. Open it from the popup or the command bar. **Download share image** makes a card in your theme's colours with your top artist and songs, ready to post. A song counts once you've heard half of it or four minutes of it (the rule Last.fm uses), and history older than about 13 months is dropped.

**Back up** saves your history, settings and lyric timings to one file, and **Restore a backup** brings them back, on this computer or another.

### Sleep timer

From the popup, pause the music in 15, 30, 45 or 60 minutes, or when the song playing ends. It fades out over the last few seconds instead of cutting off, and a moon in the dock shows the time left. Click it to cancel.

### Settings

Everything is set from the Frost button in Chrome's toolbar, in three tabs: Look, Listening and Shortcuts.

- **Theme and accent:** any of the eight themes, with its own accent or a macOS one.
- **Appearance:** Dark, Light or Auto.
- **Glass:** Regular (blurred and tinted so text stays readable), Clear (lighter, more of the art shows through) or Off.
- **Covers:** 3D, Flat or Vinyl.
- **Type:** System (San Francisco on a Mac, Segoe on Windows), Editorial (Fraunces and Figtree) or YouTube's own.
- **Album backdrop:** on or off, with a strength slider that also sets how bright the visualizer is behind the app.
- **Motion:** gentle fades between pages and a backdrop that drifts, or none.
- **Hide upgrade prompts:** removes the Premium banners and links.
- **Lyrics:** on or off, and in three sizes. **English letters** is on to begin with; turn it off to see songs in their own script, where LRCLIB has them that way. A translation and the sung line above the dock have switches of their own.
- **Visualizer:** on or off, a look for the Listening Room and one for behind the app, and how strongly it reacts.
- **Song notifications, Listening history:** each on or off.
- **Turn Frost off** at any time without removing it.

Frost also follows your system's Reduce motion, Reduce transparency and Increase contrast settings, and everything in it works from the keyboard.

## Install

Frost isn't on the Chrome Web Store yet, so you load it yourself. It takes about a minute.

1. Download the `frost-*.zip` file from the [latest release](https://github.com/apurvamukherjee/frost-yt-theme-launcher/releases/latest) and unzip it.
2. Open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped folder (the one with `manifest.json` in it).
4. Reload any open YouTube Music tab.

To update, unzip the new version over the old one, in the same folder, then press the reload arrow on Frost's card in `chrome://extensions` and reload YouTube Music. Don't remove Frost first: Chrome deletes an extension's data with it, and that includes your settings and Replay history. If you've moved the folder, use **Back up** on the Replay page before you switch.

Frost needs Chrome 116 or later.

## Privacy

Frost runs only on music.youtube.com and collects nothing about you. What it keeps, like your settings and Replay history, stays in your own Chrome. The one thing it sends anywhere is the title, artists and album of the song playing and the title and artists of the one after it, to LRCLIB to find their lyrics, and only while Synced lyrics is on.

- **Settings** are kept in Chrome sync storage, inside your own Chrome profile.
- **Album art** is read by the extension's background worker, without cookies, to pick the Cover theme's colours and to give the visualizer its picture. That's why Frost asks for access to Google's image servers (`googleusercontent.com`, `ggpht.com`, `ytimg.com`).
- **Lyrics** are looked up on `lrclib.net` with the song's title, artists and album. No cookies or account go with the request. Turn Synced lyrics off and nothing is sent. The last 200 songs' lyrics are kept on this computer, so a song you play again isn't looked up again.
- **English letters and translation** are worked out on this computer. No lyrics are sent anywhere for them.
- **Listening history** for Replay (song, artist, cover link, seconds listened, time) is kept in Chrome's local storage on this computer. It isn't synced or sent anywhere. Clear it from the Replay page, or turn it off in the settings. Frost asks for `unlimitedStorage` so a year of history doesn't hit Chrome's 10 MB limit; it shows no extra warning when you install.
- **Notifications** permission is for the optional song notifications; they stay off until you turn them on.
- **The sound** is only measured, as it plays, and only while the visualizer is on. Nothing is recorded or sent.
- **On the page,** one tiny script runs beside YouTube Music's own code. It reads the cover addresses of the songs in your queue, so covers show before you scroll to them, and asks YouTube's player for the song's time, or to go to another. Nothing else.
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
| `src/content` | The page styling, the Listening Room, the visualizer, synced lyrics, the command bar, the mini player, repeat a section and speed, the sleep timer and the 3D tilt |
| `src/popup` | The settings popup and its player controls |
| `src/replay` | The Replay page, its charts, backups and share image |
| `src/background` | Reads album art colours, looks up lyrics and handles keyboard shortcuts |
| `src/shared` | Themes, colour maths, settings, choosing, spelling and timing lyrics, springs and the messages between the parts |
| `public` | The manifest, the icons, the visualizer's small pictures and the Urdu word list |
| `test` | Unit tests, run with Node's own test runner |

## Credits

Frost is made by [Apurva Mukherjee](https://github.com/apurvamukherjee).

Fraunces and Figtree are bundled under the SIL Open Font License, and their licence files ship in `fonts/`. The Urdu word list in `words/urdu.txt` is made from Google Research's [Dakshina dataset](https://github.com/google-research-datasets/dakshina) and shared under the same licence, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The small pictures of the visualizer's looks are made from Hokusai's [*Under the Wave off Kanagawa*](https://www.metmuseum.org/art/collection/search/45434), in the public domain, from The Met's Open Access collection. Frost isn't affiliated with or endorsed by YouTube or Google. Album artwork in the screenshots belongs to its owners. The lyrics in them are placeholder lines written for the pictures, and the songs and covers in the Listening Room, mini player, popup and Replay pictures are made up.
