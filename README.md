# LittleWriter

A tiny writing companion for your desktop. Keep the buddy in a corner while you work in your usual writing app; they'll write alongside you, get distracted, take breaks, and slowly make their room their own. Set a goal if you feel like it. You don't need one just to have company.

On Windows, LittleWriter estimates how much you write from eligible virtual-key presses in other apps—**never the text you type or app names**—and this is selected on by default at first launch, with the explanation shown before anything is counted and an uncheckable opt-out right there. It cannot distinguish writing from searches, chats, or forms; paste, dictation, some IMEs, dead keys, and keyboard-layout differences can affect counts. Uncheck it during setup, pause it, or turn it off in Settings whenever you like. Estimated effort, daily progress, and estimated project progress are kept distinct from manuscript word counts measured from text you choose to provide. The Typing Speed upgrade changes the estimate rate. Your progress stays on your computer; Settings can export/import saves, and the app keeps up to three rolling local backups.

Save replacement uses a same-directory temporary file, flushes file data before atomic rename where supported, and keeps up to three rotated copies of the previous valid save. This improves recovery from process crashes and many filesystem errors, but it is **not a guarantee against sudden power loss, storage-controller failure, filesystem corruption, or hardware damage**; directory flush support varies by platform. In the Electron desktop app, legacy saves are backed up by the normal save path before a migrated copy replaces them.

Inspired by [Little Writer Desktop Companion](https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/), but made independently. [Credits and music notes](CREDITS.md).

## Download

[**Download for Windows**](https://github.com/XehtherJr/LittleWriter/releases/latest/download/LittleWriter-Setup-0.7.0.exe) · [All releases](https://github.com/XehtherJr/LittleWriter/releases)

Install once. Later versions are checked in the background; when one is ready, restart from Settings or the tray menu to install it. No account required. Only the Windows NSIS installer supports in-app updates.

The public download above is **v0.7.0**, which ships the illustrated companion, the first-launch meeting (counting is selected on by default with the disclosure shown and an uncheckable opt-out), and the shared activity model. The earlier **v0.6.1** release has update checks hard-disabled, so anyone on v0.6.1 needs to install v0.7.0 manually once; later releases can then update automatically. Windows CI covers packaging, the keyboard helper, and packaged startup behavior, but native install, DPI, and updater behavior on a physical machine is still tracked in the [recovery report](docs/recovery-report.md) validation checklist, and the generated scene images are composition evidence rather than native screenshots ([visual validation](docs/visual-validation.md)).

## From source

Requires Node.js 22.22.2 or newer. The desktop runtime uses the supported Electron 45 line; dependency updates are monitored automatically.

```bash
npm ci
npm test
npm start
```

On Windows, `npm run dist:win` makes an NSIS installer; `npm run dist:win:portable` makes a separately named portable build. The shared scene entry point is `src/ui/scene.js`; the character (Bram the hedgehog) is authored in code in `src/ui/scene/bram.js`, the rooms are authored in `src/ui/scene/nook.js` with room anchors in `src/core/rooms.js`. Game logic lives in `src/core/`; the authoritative companion activity model is `src/core/activity.js`.

`npm run render:scenes` renders the production scene code to `docs/scenes/` on any platform and records a relative timing sweep in `docs/performance.json`. These are review images, not native Windows screenshots. `npm test` includes domain, scene, storage, and real-DOM onboarding/controller integration tests. The full interface evidence for the redesign (captures of the actual app at every step of publish → purchase → next manuscript) lives in [docs/gameplay-evidence.md](docs/gameplay-evidence.md).

The sound menu includes procedural audio and credited CC0 online tracks; no commercial recordings or AI music are bundled. You can turn them off.

[Apache-2.0](LICENSE)
