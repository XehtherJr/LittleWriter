/**
 * build-win.js — helper: run `node scripts/build-win.js` on Windows
 * to build the NSIS installer + portable exe into dist/.
 * On Linux/macOS this prints instructions (use GitHub Actions instead).
 */
const { execSync } = require('child_process');
const os = require('os');

if (os.platform() !== 'win32') {
  console.log('LittleWriter Windows builds must run on Windows (or via GitHub Actions).');
  console.log('  - On Windows:  npm run dist:win');
  console.log('  - Anywhere:    push a v* tag — .github/workflows/build-windows.yml builds + releases.');
  console.log('  - Quick check: npm test  (pure domain logic, runs everywhere)');
  process.exit(0);
}
execSync('npm run dist:win', { stdio: 'inherit' });
