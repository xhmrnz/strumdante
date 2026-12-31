<div align="center">

<img src="assets/icon.svg" width="88" alt="Strumdante logo">

# Strumdante

**The song waits for your fingers.**

Finds the guitar chords of a song you are hearing, then lets you play them on a 3D neck that waits for you.

![Status: prototype](https://img.shields.io/badge/status-prototype-b93a16.svg)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![three.js r188](https://img.shields.io/badge/three.js-r188-000000.svg?logo=threedotjs&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff.svg?logo=vite&logoColor=white)
![ONNX Runtime Web](https://img.shields.io/badge/ONNX_Runtime-Web-5a6fb0.svg?logo=onnx&logoColor=white)
![Web Audio API](https://img.shields.io/badge/Web_Audio-AudioWorklet-17a398.svg)

**[Play it in your browser ↗](https://projects.xhmrnz.me/strumdante/)**

**English** · [Bahasa Indonesia](README.id.md)

<sub>From <i>strum</i> and <i>andante</i>, the musical term for "at a walking pace". Your pace.</sub>

</div>

![Strumdante hearing a C chord, with G coming up next](docs/playing.png)

<sub>Demo mode with a synthetic guitar. The hint says which fingers stay and which ones move.</sub>

Chord sheets scroll on whether you are ready or not, and your hands are too busy to stop them. Strumdante turns that
around: it shows one chord, **waits until it hears you play it**, then slides your fingers to the next shape.

![The chords found in a song, with the suggested capo](docs/song.png)

<sub>The chords of a song, ready to play, in dark mode. Tap one to replace it.</sub>

![The guitar playing the song, with stroke arrows, tempo, and repeat](docs/example.png)

<sub>**Play chords**: the arrows show each stroke in the current chord.</sub>

## Highlights

- **Finds the chords.** Play a song near the microphone, share a browser tab, or open a file. The chords appear while the
  song plays, for original recordings and acoustic versions alike.
- **Plays it for you.** The guitar on screen strums the whole song with the timing, loudness, pauses, and pitch of the
  recording. Slow it down or repeat four chords until your fingers know the way.
- **Suggests a capo**, so that hard chords become open shapes.
- **Admits doubt.** Chords it is unsure about get a dashed border, with likely replacements one tap away.
- **Patient.** Stop, or play a wrong chord, and the screen stays where it is. No score, no red marks.
- **Hands-free.** Nothing to scroll or tap. Your guitar is the controller.
- **Adaptive.** Starts at 4 strums per chord, then follows your own habit, faster or slower.
- **Clear.** Coloured, numbered fingers slide from shape to shape, with a hint about which ones stay and which ones move.
- **One step ahead.** The next chord and its diagram are always visible.
- **Forgiving.** Corrects for a guitar that is slightly out of tune, and tells you when it is far off.
- **Two languages, light and dark.** English and Indonesian. Both follow your device until you choose.
- **Private.** Sound is analysed inside the browser and never leaves your device.

## Try it

Open [projects.xhmrnz.me/strumdante](https://projects.xhmrnz.me/strumdante/).

**Find the chords of a song**

1. Click **Find song chords**. The first time, it downloads the recogniser, about 11 MB.
2. Choose where the song comes from:
   - **Microphone**: any song playing in the room.
   - **Browser tab**: a song playing in another tab. Turn on "Also share tab audio". Desktop only. No room
     noise gets in.
   - **Open file**: a song file on your device.
3. Click **Done** when the song ends. Check the chords.
4. Click **Play chords** to hear and watch the song, or **Start playing** when it is your turn.

**Just play:** click **Start playing** and play Am. No guitar nearby? Click **Watch demo**.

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
| Pause **Play chords** | Space, or tap the neck |
| See what it hears | **Details** |
| Stop | **Done** |
| English or Indonesian | **ID EN**, top right |
| Light or dark | The moon or sun, top right |

Bluetooth pedals that send PageDown and PageUp should work too.

### Your own sequence

Add the chords to the address:

```
https://projects.xhmrnz.me/strumdante/?kunci=Em,C,G,D
```

Every major and minor chord works, such as `F#m` or `Bb`. Add `&capo=2` if you use a capo: the names are then the shapes you
play. After a song search the address holds its chords, so you can bookmark it.

## The core

### Finding the chords of a song

```mermaid
flowchart TB
    A["Song<br>microphone, browser tab, or file"] --> R["Resampled to 11 kHz<br>tuning measured"]
    R --> Q["Constant-Q transform<br>24 steps per octave, 6 octaves"]
    Q --> N["BTC neural network<br>170 chord types, 10-second windows"]
    N --> T["24 major and minor chords"]
    T --> V["Key of the song + Viterbi<br>most plausible sequence"]
    V --> K["Chords, doubts, and capo"]
```

- **A neural network does the listening.** BTC is a transformer trained by the [ChordMini](https://github.com/ptnghia-j/ChordMini)
  project. It runs on your device, in a separate thread, through WebAssembly.
- **Music theory does the cleaning.** Chords outside the key need stronger evidence, and very short ones are treated as passing notes.
- **Live, then thorough.** While the song plays you see a quick guess. At the end the whole song is analysed again with overlapping
  windows, in a few seconds.

### Playing the song for you

- **Strums are sudden rises in sound.** The recording is checked every 10 ms for new energy; old ringing is ignored.
- **Each strum keeps its character:** how hard it was, when it was muted, and whether the hand went down or up. The direction is an
  estimate, from the place in the beat and how light the strum sounds.
- **The strums are played by a synthetic guitar**, one at a time and just before they are needed. That is why the tempo can change
  without changing the pitch.

### Following your playing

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

- **It verifies instead of guessing.** While you play, the sequence is known, so the question is only "still C, or already G?". That is far
  easier than naming an unknown chord.
- **Two clocks.** A short window reacts quickly to a strum, a long one separates the notes accurately.
- **Old strings are ignored.** For a moment after a strum the previous chord is still in the air. A new chord is accepted
  at once, the old one only after that ringing has passed.
- **Overtones are discounted**, so a single sung note does not pass for a chord.

![Details panel with notes heard, match scores and detection delay](docs/detail.png)

<sub>The Details panel: notes heard, best matches, strums counted, detection delay, and tuning offset.</sub>

## Built with

### Frameworks and libraries

| Name | Version | Used for | License |
|---|---|---|---|
| [three.js](https://threejs.org) | 0.188 | 3D neck, light, shadows, string vibration | MIT |
| [Vite](https://vite.dev) | 8.4 | Development server and build | MIT |
| [ONNX Runtime Web](https://onnxruntime.ai) | 1.31 | Running the neural network in the browser | MIT |
| [BTC chord model](https://github.com/ptnghia-j/ChordMini) from ChordMini | commit aa6e3a8 | Recognising chords in songs, converted to 16 bits (7.4 MB) | [MIT](public/model/LICENSE.txt) |
| [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) | via Fontsource 6.0 | Typeface | OFL 1.1 |

That is the whole list. There is no UI framework: the page is plain HTML, CSS, and JavaScript modules.

### Browser technology

| Technology | Used for |
|---|---|
| [Web Audio API](https://developer.mozilla.org/docs/Web/API/Web_Audio_API) and [AudioWorklet](https://developer.mozilla.org/docs/Web/API/AudioWorklet) | Capturing sound without blocking the page |
| [getUserMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia) | Microphone, with echo, noise, and gain filters off because they damage guitar sound |
| [getDisplayMedia](https://developer.mozilla.org/docs/Web/API/MediaDevices/getDisplayMedia) | Sound of another browser tab |
| [WebAssembly](https://developer.mozilla.org/docs/WebAssembly) and [Web Workers](https://developer.mozilla.org/docs/Web/API/Web_Workers_API) | Running the network without slowing the page |
| [WebGL](https://developer.mozilla.org/docs/Web/API/WebGL_API) | Drawing the neck, through three.js, with a small custom vertex shader for the strings |
| [Screen Wake Lock](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) | Keeping the screen on while you play |

### Written from scratch

| Part | File |
|---|---|
| Resampling, constant-Q transform, tuning of a recording | [`src/cqt.js`](src/cqt.js) |
| Song to chords: windows, key, Viterbi, doubt | [`src/song.js`](src/song.js) |
| Strums of a recording: time, loudness, muting, direction | [`src/rhythm.js`](src/rhythm.js) |
| Player with adjustable tempo | [`src/player.js`](src/player.js) |
| FFT, strum detection, pitch classes, tuning correction | [`src/listener.js`](src/listener.js) |
| Position follower | [`src/follower.js`](src/follower.js) |
| Interface text in both languages | [`src/i18n.js`](src/i18n.js) |
| Chord shapes, capo choice, sound templates, finger hints | [`src/chords.js`](src/chords.js) |
| Synthetic guitar (Karplus-Strong) | [`src/synth.js`](src/synth.js) |

Tests use the runner built into Node.js, so they need no extra library.

## How accurate is it?

### Finding the chords

Measured on **90 recordings of real acoustic guitar** by six players, from [GuitarSet](https://zenodo.org/records/3371780)
(CC BY 4.0). The figure is the share of time with the right major or minor chord.

| Style | Correct |
|---|---:|
| Singer-songwriter | 92% |
| Rock | 87% |
| Bossa nova | 81% |
| Jazz | 77% |
| Funk | 64% |
| **All** | **80%** |

- Chords without a mark were right 89% of the time. The unsure ones were right about half the time, which is why they are marked.
- Live guesses, while the music plays: about 80% on 15 of these recordings, roughly 0.3 seconds behind.
- On 40 synthetic songs, with and without band, vocals, and phone-speaker sound: 98%. Real songs are harder than these.
- A few settings were chosen on the same 90 recordings, so expect slightly less on new music.
- **Not measured yet:** commercial recordings with a full band, and songs picked up across a room.

### Playing the song for you

Measured on the same 90 recordings, where every string was logged separately.

| Check | Result |
|---|---:|
| Strums on three or more strings that were found | 94% |
| All strums and single notes that were found | 84% |
| Strums played that were really in the recording | 86% |
| Timing error, for 8 out of 10 strums | About 0.01 s or less |
| Stroke direction, down or up | 77% |

In synthetic songs with drums, bass, and vocals, about three quarters of the guitar strums were found, and the direction was right
only 63% of the time.

### Following your playing

These come from a **synthetic guitar**, except the last row.

| Check | Result |
|---|---|
| Chord changes recognised, in four conditions: clean, quiet, echo, and thin phone-like sound | 192 of 192 |
| Delay from strum to recognition, 96 chord changes | Median 0.17 s, longest 0.22 s |
| Guitar out of tune by 35 to 40 cents | All 9 chords recognised |
| Wrong chords, and single voice-like notes | Did not move the screen |
| Whole path in Chrome, with a recording as the microphone | Correct order, wrong chord ignored |
| Real rock and singer-songwriter recordings by players who do not wait for the screen | 204 of 264 chords followed in time |

## Research behind it

| Source | What we learned | What Strumdante does |
|---|---|---|
| [Poltronieri et al., 2025][ace] | Even experts can disagree on chords: on one set of 50 songs they shared the same root about 76% of the time | Marks doubtful chords and lets you replace them |
| [Phan et al., 2026][mini] | Training on songs without chord labels makes a compact network better | Uses the network they released |
| [Audio Degradation Toolbox, 2013][adt] | Phone playback cut one chord detector from 0.84 to 0.36, because low notes disappear | Tests with the low notes removed |
| [Lerch, 2006][lerch] | Correcting the tuning raised key detection from about 71% to 77% | Measures and corrects the tuning offset |
| [Guitar strumming transcription, 2025][strum] | About 90% on major and minor chords is possible with a phone microphone and a real acoustic guitar | Targets major and minor chords first |
| [Ease of playing chords, 2023][ease] | Difficulty is both physical and mental | Easy shapes, and hints about which fingers move |

## Limitations

- An early prototype. Expect mistakes in fast funk and jazz, and check chords with a dashed border.
- Major and minor chords only. A seventh or suspended chord is shown as the nearest of the two.
- **Play chords** strums whole chords. Picked single strings become soft strums, and the sound is a synthetic guitar, not a copy
  of the one in the recording. In songs with drums, some strums follow the drums.
- Songs up to 12 minutes. Sharing a tab needs a desktop browser.
- Made for strumming, not fingerpicking.
- While you play along, a song on loudspeakers reaches the microphone too. Use earphones.
- Only tested in Chrome. The view is right-handed.

## Roadmap

- [x] Find the chords of a song
- [x] Capo suggestions
- [x] Play the song with its own rhythm
- [ ] Play picked strings one by one
- [ ] Follow real guitars more reliably
- [ ] Seventh and suspended chords
- [ ] Jump to another section by simply playing it
- [ ] "Follow the song" mode, at the tempo of the recording
- [x] English interface, dark mode

## Privacy

- No account, no telemetry, no cloud. The page only loads its own files and sends nothing anywhere.
- While you play, sound is analysed block by block and dropped. A song is kept in memory until its chords are found, then
  dropped too. Only the chords and the strum times remain, until you close the page. Nothing is saved to a file.

## Build and contribute

```
npm test
npm run build
```

The build is a static site in `dist/` that any web host can serve. The project layout, how to add a chord, and how to tune the
detection are in [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 xhmrnz. The libraries and the typeface keep their own licenses, listed under [Built with](#built-with).

[mini]: https://arxiv.org/abs/2602.19778
[ace]: https://arxiv.org/abs/2509.01588
[adt]: https://archives.ismir.net/ismir2013/paper/000145.pdf
[lerch]: https://archives.ismir.net/ismir2006/paper/000115.pdf
[strum]: https://arxiv.org/abs/2508.07973
[ease]: https://archives.ismir.net/ismir2023/paper/000086.pdf
