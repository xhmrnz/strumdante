# Contributing to Strumdante

**English** · [Bahasa Indonesia](CONTRIBUTING.id.md)

The most useful contribution right now is a report from a real guitar.

## Report how it went

Click **Details** while playing, take a screenshot when a chord is missed or late, and open an issue with:

- the chord you played, and the chord it heard
- acoustic or electric guitar, and the microphone (laptop, phone, headset)
- browser and device

## Set up

```
npm install
npm run dev
npm test
```

## Project layout

| Path | Job |
|---|---|
| `index.html`, `src/main.js`, `src/style.css` | The page |
| `src/i18n.js` | Every visible text, in English and Indonesian |
| `src/stage.js` | 3D neck |
| `src/audio.js`, `public/capture-worklet.js` | Microphone and demo input |
| `src/song-worker.js` | Runs the song recogniser beside the page |
| `src/song.js`, `src/cqt.js` | Song to chords |
| `src/rhythm.js`, `src/player.js` | Reads the strums of a song and plays them |
| `public/model/` | The BTC neural network and its license |
| `src/listener.js` | Sound to notes, strums, and chord scores |
| `src/follower.js` | The player's place in the sequence |
| `src/chords.js` | Chord shapes, sound templates, finger hints |
| `src/synth.js` | Synthetic guitar for the demo and tests |
| `test/` | Tests, run in parallel by file |

`song.js`, `cqt.js`, `rhythm.js`, `listener.js`, `follower.js`, `chords.js`, and `synth.js` do not touch the browser, so the tests run the real code in Node.js.

## Add a chord

Every major and minor chord exists already: open shapes are listed by hand, the others are generated as barre chords. To use a
different shape, add a line to `SHAPES` in `src/chords.js`:

```js
Am: shape([x, 0, 2, 2, 1, 0], [[1, 1, 4], [2, 2, 2], [3, 2, 3]]),
```

- The first list is the fret per string, from low E to high e. `0` is open, `x` is muted.
- Each finger is `[finger, fret, string]`, with strings counted from 0.
- A fourth number lets one finger press several strings: `[1, 1, 4, 5]`.

Only major and minor chords can be recognised for now. `npm test` checks that the notes and the fingers match.

## Tune the detection

The constants are at the top of `src/follower.js`:

| Constant | Effect |
|---|---|
| `MIN_SCORE` | Lower it if correct chords are ignored; raise it if noise is accepted |
| `RIVAL_SLACK` | How far a similar chord may score above the expected one |
| `LEAD` | How clearly the new chord must beat the old one |
| `STABLE_FRAMES` | Lower is faster, higher is steadier. One frame is about 21 ms |
| `OLD_SOUND` | How long the previous chord is expected to keep ringing, in seconds |

`CHANGE`, `OUTSIDE`, and `DOUBT` at the top of `src/song.js` control how songs are read: how costly a chord change is, how costly a
chord outside the key is, and how readily it answers "no chord".

## Before a pull request

- `npm test` passes, and a new behaviour has a test.
- Text in the interface and the documentation is updated in both languages.
- No recordings or data that you do not have the right to share.

By contributing you agree that your work is released under the [MIT license](LICENSE).
