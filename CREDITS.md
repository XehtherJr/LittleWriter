# Credits

LittleWriter is an independent writing companion inspired by [Little Writer Desktop Companion](https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/). Its body-doubling premise and projects → rewards → room-customization loop come from that game's idea. This is not an official version or a 1:1 copy.

The built-in soundscapes are procedural Web Audio, composed in code. No recordings are bundled; no AI-generated music is used. The coffee-shop track is a small original piano-and-cups piece rather than a licensed recording. The optional online CC0 tracks and local-file player lets you choose music downloaded yourself. Verified CC0 recordings include [Chill lofi inspired (loop edit)](https://opengameart.org/content/chill-lofi-inspired-loop-edit), composed by omfgdude and loop-edited by qubodup, and [Cozy Puzzle In-Game 3](https://opengameart.org/content/cozy-puzzle-in-game-3) by MintoDog. Their OpenGameArt pages list CC0; the audio streams only when the user selects it, and is **not bundled**, and a chosen file is not stored in the app save. Other sites may list tracks under CC BY-NC-ND or bespoke terms: “free download” does not itself grant redistribution rights. Add bundled recordings only after the actual file and its terms can be verified and credited.


## Bundled artwork

The illustrated room backgrounds, Writer/Storyteller/Frog sprites, pose frames, and clothing masks under `assets/` are original LittleWriter project artwork, created for this overhaul and distributed with the project under Apache-2.0. They are not extracted from, traced over, or copied from Little Writer Desktop Companion. The classic Cat, Robot, and Ghost companions are drawn procedurally in code and have no external image source. No third-party sprite packs, fonts, icon sets, or stock images are bundled.

The six room backgrounds are the immutable base scenes. Decorations, milestone books, cups, plants, and similar progress props are drawn separately in `src/ui/scene/props.js`; outfits are applied through the explicit per-pose masks under `assets/masks/`. If future artwork is added, its author, source, license, and any required attribution must be recorded here before it ships.

The optional rule-based grammar/style modules in `src/core/` are retained, but the current corner-buddy interface does not send your writing to any grammar service or read document content. The Windows background counter receives only key-press counts and can be paused.

LittleWriter is licensed under [Apache-2.0](LICENSE).
