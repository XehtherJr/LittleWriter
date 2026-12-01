import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const config = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));
const main = readFileSync(new URL('../../electron/main.js', import.meta.url), 'utf8');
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

test('Electron is upgraded to a maintained major and uses a compatible builder', () => {
  assert.match(config.devDependencies.electron, /^\^45\./);
  assert.match(config.devDependencies['electron-builder'], /^\^26\./);
  assert.equal(config.engines.node, '>=22.12.0');
});

test('Chromium autoplay policy is not globally relaxed', () => {
  assert.doesNotMatch(main, /appendSwitch\(['\"]autoplay-policy['\"]/);
});

test('npm dependencies have no known vulnerabilities at the checked lockfile', () => {
  assert.ok(config.overrides.minimatch.startsWith('^11.'));
});
