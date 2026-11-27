# Credits

## Original idea
LittleWriter is inspired by **Little Writer Desktop Companion**
([Steam page](https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/)),
a desktop game where your companion is an ambitious writer with very little
discipline: you type, they write too, and every keystroke moves their work
forward. The productivity ↔ reward loop (projects → coins → outfits/rooms/skills,
visible locked previews, reward-phase mail, progress bars, long-term goals) and
the body-doubling premise come from that game and its design video transcript.
LittleWriter is **not** a 1:1 clone — it is a Windows app for casual writers
(journals, hobby notes, school essays, work reports, emails, stories, blogs)
with added writing help, procedural music, and a rest timer. All credit for the
original concept goes to the Little Writer Desktop Companion creator.

## Music — no copyrighted songs bundled
All built-in tracks are **original procedural audio** synthesized live with the
Web Audio API (oscillators, filtered noise, Karplus-Strong plucked strings).
Nothing is AI-generated, sampled, or downloaded.

- **Coffee Shop** — brown-noise room tone + band-passed murmur + synthesized cup clinks. Original.
- **Lofi Beats** — original chord pads (Am7–Fmaj7–Cmaj7–G), soft kick/hat, vinyl crackle. Original.
- **Chill Guitar** — original Karplus-Strong pentatonic plucks over warm pads. Original, royalty-free.
  This is a *style* nod to chill-guitar artists like RJ Pasin and Connor Elgie, but
  **none of their recordings are included** (they are copyrighted). Support them directly:
  RJ Pasin on YouTube/Spotify, Connor Elgie on YouTube/Spotify.
- **Rain on Window** — filtered white noise + distant thunder swells. Original.
- **Silent** — opt-out. No music.

Users may load their own local audio files in the Music tab. If you add copyrighted
music yourself, you are responsible for your own rights.

Optional free listening (not bundled): Kevin MacLeod (incompetech.com, CC-BY),
Free Music Archive (freemusicarchive.org), YouTube Audio Library.

## Free public APIs (optional, no key, no payment)
- **LanguageTool** — `https://languagetool.org/api/v2/check` — optional grammar check. Free, no API key.
- **Datamuse** — `https://api.datamuse.com/words` — optional live synonyms. Free, no API key.
- **DictionaryAPI** — `https://api.dictionaryapi.dev/api/v2/entries/en/` — optional definitions. Free, no API key.

All three are **opt-in** (LanguageTool off by default), degrade gracefully offline,
and never train on your writing. Local rule-based checks always run first.

## Code
- Domain logic (`src/core/`) is pure JavaScript, browser- and Node-executable,
  following the modular pattern of [FretHub](https://github.com/XehtherJr/FretHub)
  (pure `src/core` + thin UI, each module with tests).
- Windows shell: Electron + electron-builder (MIT).
- License: Apache-2.0 (see LICENSE).
