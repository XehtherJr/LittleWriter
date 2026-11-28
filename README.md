# LittleWriter

A tiny writing companion for your desktop. Keep the buddy in a corner while you work in your usual writing app; they'll write alongside you, get distracted, take breaks, and slowly make their room their own. Set a goal if you feel like it. You don't need one just to have company.

LittleWriter counts key presses across Windows apps automatically, **not what you type**. The word total is an estimate—not a reading of your document—and can be paused in Settings. Your progress stays on your computer.

Inspired by [Little Writer Desktop Companion](https://store.steampowered.com/app/4672770/Little_Writer_Desktop_Companion/), but made independently. [Credits and music notes](CREDITS.md).

## Download

[**Download for Windows**](https://github.com/XehtherJr/LittleWriter/releases/latest/download/LittleWriter-Setup-0.6.1.exe) · [Current private releases](https://github.com/XehtherJr/LittleWriter/releases)

The linked installer is v0.6.1 on the private source repository. The visual overhaul is unreleased. The next installer will use the separate public [release feed](https://github.com/XehtherJr/LittleWriter-Releases/releases) for automatic updates once it has been created and populated; no sign-in will be required to download it. The app itself needs no account.

## From source

Requires Node.js 22+.

```bash
npm ci
npm test
npm start
```

On Windows, `npm run dist:win` makes an installer. The buddy is drawn in `src/ui/scene.js`; game logic lives in `src/core/`. The sound menu includes procedural audio and credited CC0 online tracks; no commercial recordings or AI music are bundled. You can turn them off.

[Apache-2.0](LICENSE)
