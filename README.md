# Gitar Karaoke

**English** · [Bahasa Indonesia](README.id.md)

Karaoke for guitar chords. The page shows one chord at a time on a 3D guitar neck, listens to your guitar, and moves on only when it hears you play the right chord. No scrolling, no hands needed.

![The F chord on the 3D neck, with C coming up next](docs/screenshot.png)

> **Status: early prototype.** It has been tested with a synthetic guitar only, not yet with real ones. It follows a chord sequence you give it; it does not analyse songs yet. The interface is in Indonesian.

## Features

- **Waits for you.** Stop, or play a wrong chord, and the screen stays where it is.
- **Adapts to your strumming.** It starts at 4 strums per chord, then follows your habit.
- **Shows what each finger does.** Fingers slide from one shape to the next, with a hint such as "fingers 1 and 2 stay, finger 3 moves".
- **Shows the next chord early**, with a small diagram.
- **Private.** Sound is analysed in the browser and never leaves your device.
- **Tolerates guitars that are slightly out of tune**, and tells you when the strings are clearly too high or too low.

## Getting started

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
git clone https://github.com/xhmrnz/gitar-karaoke.git
cd gitar-karaoke
npm install
npm run dev
```

Open http://127.0.0.1:5180. Browsers allow the microphone only on `localhost` or `https`.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm test` | Run the tests |
| `npm run build` | Build a static site into `dist/` |

## Using it

| Button | Meaning |
|---|---|
| **Mulai main** | Start playing, with the microphone |
| **Lihat contoh** | Watch a demo with a synthetic guitar, no microphone |
| **Detail** | Show the notes heard, match scores and detection delay |
| **Selesai** | Stop |

Move by hand with Space, →, PageDown (Bluetooth pedals) or a tap on the neck. Go back with ← or PageUp.

Choose your own sequence in the address: `http://127.0.0.1:5180/?kunci=Em,C,G,D`
Available chords: Am, F, C, G, Em, E, Dm, D, A.

## How it works

```
microphone → capture-worklet.js → listener.js → follower.js → main.js + stage.js
             1024-sample blocks   notes, strums   position      screen
```

1. **Listener** runs two FFTs on every block. A short one (about 21 ms) catches strums from sudden jumps in the spectrum. A long one (about 170 ms) finds the notes.
2. Overtones are reduced, tuning offset is corrected, and the notes are folded into 12 pitch classes. That is compared with the templates of 24 major and minor chords.
3. **Follower** already knows the sequence, so it only asks: is this still the current chord, or the next one? That is much easier than naming an unknown chord.
4. A chord counts when it stays the best match for 4 blocks in a row (about 85 ms) after a strum.

### Files

| File | Job |
|---|---|
| `src/listener.js` | Sound to notes, strums and chord scores |
| `src/follower.js` | Tracks the player's place in the sequence |
| `src/chords.js` | Chord shapes, sound templates, finger hints |
| `src/stage.js` | 3D neck (three.js) |
| `src/audio.js`, `public/capture-worklet.js` | Microphone and demo input |
| `src/synth.js` | Synthetic guitar for the demo and the tests |
| `src/main.js`, `src/style.css`, `index.html` | The page |

### Tuning the detection

Open **Detail** while playing, then adjust the constants at the top of `src/follower.js`:

| Constant | Effect |
|---|---|
| `MIN_SCORE` | Lower it if correct chords are ignored; raise it if noise is accepted |
| `RIVAL_SLACK` | How far a similar chord may score above the expected one |
| `LEAD` | How clearly the new chord must beat the old one |
| `STABLE_FRAMES` | Lower is faster, higher is steadier |

### Adding a chord

Add a line to `SHAPES` in `src/chords.js`. Strings run from low E to high e, `x` is a muted string, and each finger is `[finger, fret, string]` with strings counted from 0:

```js
Am: shape([x, 0, 2, 2, 1, 0], [[1, 1, 4], [2, 2, 2], [3, 2, 3]]),
```

A fourth number makes one finger press several strings. Only major and minor chords can be recognised for now. `npm test` checks that the notes and fingers match.

## Tests

The tests play a synthetic guitar into the same code the browser uses: different tempos, out-of-tune strings, muted strings, echo, thin phone-like sound, wrong chords, long pauses and single voice-like notes. They do not prove accuracy on a real guitar.

## Not there yet

- Finding the chords of a song from its recording
- Jumping to another section
- Fingerpicking
- Playing along with a song on loudspeakers (use earphones)
- Seventh chords, capo, left-handed view

## License

[MIT](LICENSE) © 2026 xhmrnz

Built with [three.js](https://threejs.org) (MIT), [Vite](https://vite.dev) (MIT) and the [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) font (SIL Open Font License 1.1).
