// Atomic same-directory replacement: a crash during serialization/write leaves the old save intact.
const fs = require('fs');
const path = require('path');

function writeSave(file, data, io = fs) {
  const dir = path.dirname(file);
  io.mkdirSync(dir, { recursive: true });
  const temp = file + '.tmp';
  try {
    io.writeFileSync(temp, JSON.stringify(data, null, 2), 'utf8');
    io.renameSync(temp, file);
    return true;
  } catch (error) {
    try { io.unlinkSync(temp); } catch { /* temp may not exist */ }
    return false;
  }
}
function readSave(file, io = fs) {
  try { return JSON.parse(io.readFileSync(file, 'utf8')); }
  catch { return null; }
}
module.exports = { writeSave, readSave };
