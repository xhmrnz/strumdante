<div align="center">

<img src="assets/icon.svg" width="88" alt="Strumdante logo">

# Strumdante

**The song waits for your fingers.**

Karaoke for guitar chords: a 3D neck in your browser that listens to you play and moves on when you get it right.

![Status: prototype](https://img.shields.io/badge/status-prototype-b93a16.svg)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![three.js r188](https://img.shields.io/badge/three.js-r188-000000.svg?logo=threedotjs&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff.svg?logo=vite&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio-AudioWorklet-17a398.svg)

**[Play it in your browser ↗](https://xhmrnz.me/strumdante/)**

**English** · [Bahasa Indonesia](README.id.md)

<sub>From <i>strum</i> and <i>andante</i>, the musical term for "at a walking pace". Your pace.</sub>

</div>

![Strumdante hearing a C chord, with G coming up next](docs/playing.png)

<sub>Demo mode with a synthetic guitar. The interface is in Indonesian: "Finger 1 stays, fingers 2 and 3 move".</sub>

Chord sheets scroll on whether you are ready or not, and your hands are too busy to stop them. Strumdante turns that
around: it shows one chord, **waits until it hears you play it**, then slides your fingers to the next shape.

## Highlights

- **Patient.** Stop, or play a wrong chord, and the screen stays where it is. No score, no red marks.
- **Hands-free.** Nothing to scroll or tap. Your guitar is the controller.
- **Adaptive.** Starts at 4 strums per chord, then follows your own habit, faster or slower.
- **Clear.** Coloured, numbered fingers slide from shape to shape, with a hint about which ones stay and which ones move.
- **One step ahead.** The next chord and its diagram are always visible.
- **Forgiving.** Corrects for a guitar that is slightly out of tune, and tells you when it is far off.
- **Private.** Sound is analysed inside the browser and never leaves your device.

## Try it

Open [xhmrnz.me/strumdante](https://xhmrnz.me/strumdante/), click **Mulai main** (start playing), allow the microphone, and play Am.
No guitar nearby? Click **Lihat contoh** (watch the demo).

To run it on your computer, you need [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/xhmrnz/strumdante.git
cd strumdante
npm install
npm run dev
```

Then open http://127.0.0.1:5180.

> Browsers allow the microphone only on `localhost` or `https`. On a phone, use the website.

### Controls

| Action | How |
|---|---|
| Next chord | Play it. Or press Space, →, PageDown, or tap the neck |
| Previous chord | ← or PageUp |
| See what it hears | **Detail** |
| Stop | **Selesai** |

Bluetooth pedals that send PageDown and PageUp should work too.

### Your own sequence

Add the chords to the address:

```
https://xhmrnz.me/strumdante/?kunci=Em,C,G,D
```

Available now: `Am` `A` `C` `D` `Dm` `E` `Em` `F` `G`. F uses the easy 4-string shape.

## The core

```mermaid
flowchart TB
    M["Microphone<br>voice filters switched off"] --> W["AudioWorklet<br>blocks of 1024 samples"]
    G["Synthetic guitar<br>demo mode and tests"] --> W
    W --> S["Short FFT, 21 ms<br>was there a strum?"]
    W --> L["Long FFT, 170 ms<br>which notes?"]
    L --> C["12 pitch classes<br>overtones reduced, tuning corrected"]
    C --> T["Compared with 24 chords"]
    S --> F["Follower<br>still this chord, or the next one?"]
    T --> F
    F --> U["3D neck, chord names, strum counter"]
```

- **It verifies instead of guessing.** The sequence is known, so the question is only "still C, or already G?". That is far
  easier than naming an unknown chord.
- **Two clocks.** A short window reacts quickly to a strum, a long one separates the notes accurately.
- **Old strings are ignored.** For a moment after a strum the previous chord is still in the air. A new chord is accepted
  at once, the old one only after that ringing has passed.
- **Overtones are discounted**, so a single sung note does not pass for a chord.

![Detail panel with notes heard, match scores and detection delay](docs/detail.png)

<sub>The Detail panel: notes heard, best matches, strums counted, detection delay, and tuning offset.</sub>

## Built with

### Frameworks and libraries

| Name | Version | Used for | License |
|---|---|---|---|
| [three.js](https://threejs.org) | 0.188 | 3D neck, light, shadows, string vibration | MIT |
| [Vite](https://vite.dev) | 8.4 | Development server and build | MIT |
| [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) | via Fontsource 6.0 | Typeface | OFL 1.1 |

That is the whole list. There is no UI framework: the page is plain HTML, CSS, and JavaScript modules.

### Browser technology

| Technology | Used for |
|---|---|
| [Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) and [AudioWorklet](https://developer.mozilla.org/docs/Web/API/AudioWorklet) | Capturing sound without blocking the page |
| [getUserMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia) | Microphone, with echo, noise, and gain filters off because they damage guitar sound |
| [WebGL](https://developer.mozilla.org/docs/Web/API/WebGL_API) | Drawing the neck, through three.js, with a small custom vertex shader for the strings |
| [Screen Wake Lock](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) | Keeping the screen on while you play |

### Written from scratch

| Part | File |
|---|---|
| FFT, strum detection, pitch classes, tuning correction | [`src/listener.js`](src/listener.js) |
| Position follower | [`src/follower.js`](src/follower.js) |
| Chord shapes, sound templates, finger hints | [`src/chords.js`](src/chords.js) |
| Synthetic guitar (Karplus-Strong) | [`src/synth.js`](src/synth.js) |

Tests use the runner built into Node.js, so they need no extra library.

## How accurate is it?

**These numbers come from a synthetic guitar.** Real guitars, rooms, and microphones are messier, and that has not been
measured yet.

| Check | Result |
|---|---|
| Chord changes recognised, in four conditions: clean, quiet, echo, and thin phone-like sound | 192 of 192 |
| Delay from strum to recognition, 96 chord changes | Median 0.17 s, longest 0.22 s |
| Guitar out of tune by 35 to 40 cents | All 9 chords recognised |
| Wrong chords, and single voice-like notes | Did not move the screen |
| Whole path in Chrome, with a recording as the microphone | Correct order, wrong chord ignored |

## Research behind it

| Source | What we learned | What Strumdante does |
|---|---|---|
| [Poltronieri et al., 2025][ace] | Even experts can disagree on chords: on one set of 50 songs they shared the same root about 76% of the time | Follows a known sequence instead of claiming to name every chord |
| [Audio Degradation Toolbox, 2013][adt] | Phone playback cut one chord detector from 0.84 to 0.36, because low notes disappear | Tests with the low notes removed |
| [Lerch, 2006][lerch] | Correcting the tuning raised key detection from about 71% to 77% | Measures and corrects the tuning offset |
| [Guitar strumming transcription, 2025][strum] | About 90% on major and minor chords is possible with a phone microphone and a real acoustic guitar | Targets major and minor chords first |
| [Ease of playing chords, 2023][ease] | Difficulty is both physical and mental | Easy shapes, and hints about which fingers move |

## Limitations

- An early prototype, not yet tested with real guitars.
- It does not find the chords of a song. You provide the sequence.
- Major and minor chords only. No sevenths, slash chords, or capo.
- Made for strumming, not fingerpicking.
- A song playing on loudspeakers reaches the microphone too. Use earphones.
- Only tested in Chrome. The interface is in Indonesian only, with a right-handed view.

## Roadmap

- [ ] Tune the detection with real guitars
- [ ] Find the chords of a song from its recording, possibly with [ChordMini](https://github.com/ptnghia-j/ChordMini)
- [ ] Easier versions and capo suggestions
- [ ] Jump to another section by simply playing it
- [ ] "Follow the song" mode, at the tempo of the recording
- [ ] English interface

## Privacy

- No account, no telemetry, no cloud. The page only loads its own files and sends nothing anywhere.
- Sound is analysed in memory, block by block, and is never recorded or stored.

## Build and contribute

```
npm test
npm run build
```

The build is a static site in `dist/` that any web host can serve. The project layout, how to add a chord, and how to tune the
detection are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 xhmrnz. The libraries and the typeface keep their own licenses, listed under [Built with](#built-with).

[ace]: https://arxiv.org/abs/2509.01588
[adt]: https://archives.ismir.net/ismir2013/paper/000145.pdf
[lerch]: https://archives.ismir.net/ismir2006/paper/000115.pdf
[strum]: https://arxiv.org/abs/2508.07973
[ease]: https://archives.ismir.net/ismir2023/paper/000086.pdf
