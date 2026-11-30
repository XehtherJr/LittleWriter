import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
test('Windows helper is copied outside asar so PowerShell can run it', () => {
  assert.ok(config.build.extraResources.some(r => r.from === 'electron/global-keys.ps1' && r.to === 'global-keys.ps1'));
});
test('NSIS release includes a GitHub update provider', () => {
  assert.ok(config.build.win.target.some(t => t.target === 'nsis'));
  assert.ok(config.build.publish.some(p => p.provider === 'github' && p.repo === 'LittleWriter'));
  assert.ok(config.dependencies['electron-updater']);
});


test('assisted Windows installer asks before adding an optional Desktop shortcut', () => {
  const nsis = readFileSync(new URL('../../build/installer.nsh', import.meta.url), 'utf8');
  assert.equal(config.build.nsis.oneClick, false);
  assert.equal(config.build.nsis.createDesktopShortcut, false);
  assert.match(nsis, /Page custom DesktopShortcutPage/);
  assert.match(nsis, /NSD_CreateCheckbox/);
  assert.match(nsis, /customUnInstall/);
});

test('public GitHub feed and tag publisher use the same repository and exclude debug files', () => {
  const workflow = readFileSync(new URL('../../.github/workflows/build-windows.yml', import.meta.url), 'utf8');
  const main = readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
  assert.equal(config.build.publish[0].repo, 'LittleWriter');
  assert.match(main, /XehtherJr\/LittleWriter\/releases/);
  assert.match(workflow, /dist\/latest\.yml/);
  assert.match(workflow, /dist\/LittleWriter-Setup-\*\.exe\.blockmap/);
  assert.doesNotMatch(workflow, /files: dist\/\*/);
});
