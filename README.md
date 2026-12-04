# LittleWriter

A small writing companion for your desktop. Keep it in a corner while you work in
your own writing app — it writes alongside you, gets distracted, takes breaks,
and slowly makes its room its own. Set a goal if you want one. You don't need one
just to have company.

![The current committed scene render: Bram the hedgehog writing at his desk](docs/scenes/scene-writing.png)

*(Rendered by the scene code itself — a review image, not a native Windows screenshot. The redesign's artwork is under re-direction; see below.)*

## What it does

- **Writes with you.** A little animal sits at a desk in a lamplit nook. While you
  work, it works; when you pause for a while, it does its own thing (a think, a
  stretch, tea, a read, a rest on the couch).
- **Tracks your progress, visibly.** Projects are chosen by ambition — Tiny Story
  to full 25,000-word series — with the manuscript's progress always on screen.
  Publishing earns royalties; royalties buy upgrades, furniture, outfits and
  locations.
- **Keeps fiction and reality separate.** The manuscript counts words from text
  you provide only — the *fictional* companion writes at a fictional rate. Your
  own output is estimated from keystrokes in other apps (Windows), never your
  words, and the two are never merged into one number.
- **Works offline, keeps your data.** Everything lives on your machine; saves are
  atomic with rolling backups, and you can export/import a save from Settings.
- **Privacy first, honestly.** On Windows, counting is **on by default at first
  launch with the explanation shown and an opt-out right there**. It listens to
  virtual-key presses only — never characters, never app names — and you can
  uncheck it, pause it, or disable it in Settings at any time. It can't tell
  writing from chats or search boxes, and paste/dictation can skew counts.

## What it looks like

The redesigned single-window app (compact card + expandable room) is in review on
[PR #18](https://github.com/XehtherJr/LittleWriter/pull/18) — a **draft**, not a
release. Captured walkthroughs of the actual redesigned interface (first launch →
publish → earn → upgrades → next manuscript) are in
[docs/gameplay-evidence.md](docs/gameplay-evidence.md), with the full reference
study in [docs/reference-study.md](docs/reference-study.md). The current committed
artwork (above) is being re-directed; new character and room direction is under
evaluation in [docs/art-direction/](docs/art-direction/) — nothing merges until
the art direction is approved.

## Download

[**Download for Windows**](https://github.com/XehtherJr/LittleWriter/releases/latest/download/LittleWriter-Setup-0.7.0.exe) · [All releases](https://github.com/XehtherJr/LittleWriter/releases)

The public download is **v0.7.0**. A redesigned v0.8 candidate built by CI from the
current branch is attached to the draft PR for review only — it has not been
install-tested on a physical Windows machine and is not published. The in-app
updater applies only to the Windows NSIS installer; v0.6.1 needs one manual
install of v0.7.0 before it can update automatically.

## From source

Requires Node.js 22.22.2+.

```bash
npm ci
npm test
npm start
```

Game logic lives in `src/core/` (the activity model is `src/core/activity.js`);
the scene renderer is `src/ui/scene.js` with content modules alongside it.
`npm run render:scenes` regenerates the review images. `npm test` runs the full
suite including real-DOM onboarding/controller integration tests.

[Credits and music notes](CREDITS.md) · [Apache-2.0](LICENSE)
