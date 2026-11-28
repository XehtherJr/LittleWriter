# Credits

LittleWriter is an independent writing companion inspired by [Little Writer Desktop Companion](https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/). Its body-doubling premise and projects → rewards → room-customization loop come from that game's idea. This is not an official version or a 1:1 copy.

The built-in soundscapes are procedural Web Audio, composed in code. No recordings by RJ Pasin, Connor Elgie, or anyone else are bundled; no AI-generated music is used. The coffee-shop track is a small original piano-and-cups piece rather than a licensed recording. The optional online CC0 tracks and local-file player lets you choose music downloaded yourself. Verified CC0 recordings include [Chill lofi inspired (loop edit)](https://opengameart.org/content/chill-lofi-inspired-loop-edit), composed by omfgdude and loop-edited by qubodup, and [Cozy Puzzle In-Game 3](https://opengameart.org/content/cozy-puzzle-in-game-3) by MintoDog. Their OpenGameArt pages list CC0; the audio streams only when the user selects it, and is **not bundled**, and a chosen file is not stored in the app save. Other sites may list tracks under CC BY-NC-ND or bespoke terms: “free download” does not itself grant redistribution rights. Add bundled recordings only after the actual file and its terms can be verified and credited.

The optional rule-based grammar/style modules in `src/core/` are retained, but the current corner-buddy interface does not send your writing to any grammar service or read document content. The Windows background counter receives only key-press counts and can be paused.

Domain logic follows the pure-module design pattern of [FretHub](https://github.com/XehtherJr/FretHub). LittleWriter is licensed under [Apache-2.0](LICENSE).

The new room background and writer poses are original static pixel-art assets produced for this project with an image-generation tool, then edited and composited locally. They do not use the reference game's sprites or room art; the app has no runtime AI or image-generation service. The alternative character presets still use the procedural renderer until they receive matching art.
