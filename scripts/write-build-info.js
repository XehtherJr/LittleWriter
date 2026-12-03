/* Stamp the packaged app with the exact source revision. Keeps support reports
 * tied to an implementation instead of a guess about which installer was used.
 */
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

let commit = 'unknown';
try {
  commit = execFileSync('git', ['rev-parse', '--short=12', 'HEAD'], {
    cwd: path.join(__dirname, '..'), encoding: 'utf8', timeout: 5000,
  }).trim() || 'unknown';
} catch { /* source archive without git metadata */ }

const info = {
  commit,
  builtAt: new Date().toISOString(),
  version: require('../package.json').version,
};
fs.writeFileSync(path.join(__dirname, '..', 'electron', 'build-info.json'), `${JSON.stringify(info, null, 2)}\n`);
console.log(`Stamped LittleWriter ${info.version} build ${commit}`);