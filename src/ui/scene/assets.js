/* Explicit, observable loading for the illustrated scene.
 *
 * A missing asset must never silently turn the companion back into an older
 * procedural experience. Every image has a status, failures are reported to
 * the UI, and the fallback renderer is a deliberate, visible choice.
 */

const records = new Map();
const listeners = new Set();

function notify() {
  for (const listener of listeners) {
    try { listener(assetReport()); } catch { /* diagnostics must not break rendering */ }
  }
}

export function loadImage(name) {
  if (records.has(name)) return records.get(name);
  const record = { name, image: null, status: 'loading', error: '' };
  records.set(name, record);
  if (typeof Image === 'undefined') {
    record.status = 'unavailable';
    record.error = 'Image API unavailable in this environment.';
    return record;
  }
  const img = new Image();
  record.image = img;
  img.onload = () => { record.status = 'loaded'; notify(); };
  img.onerror = () => {
    record.status = 'error';
    record.error = `Could not load ${name}.`;
    notify();
  };
  try {
    img.src = new URL(`../../../assets/${name}`, import.meta.url).href;
  } catch (error) {
    record.status = 'error';
    record.error = `Invalid asset path for ${name}: ${error.message}`;
    notify();
  }
  return record;
}

export const assetReady = record => record?.status === 'loaded' && record.image?.naturalWidth > 0;

export function onAssetsChanged(callback) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function assetReport() {
  const all = [...records.values()];
  return {
    total: all.length,
    loaded: all.filter(record => record.status === 'loaded').length,
    pending: all.filter(record => record.status === 'loading').length,
    failed: all.filter(record => record.status === 'error' || record.status === 'unavailable')
      .map(record => ({ name: record.name, error: record.error })),
  };
}

/** Names required for a fully illustrated companion in a room. */
export const CHARACTER_POSES = {
  writer: ['idle', 'walk', 'walk2', 'writing', 'greeting', 'reading', 'drinking', 'rest', 'stretch'],
  frog: ['idle', 'walk', 'walk2', 'writing', 'greeting', 'reading', 'drinking', 'rest', 'stretch'],
  juniper: ['idle', 'walk', 'walk2', 'writing', 'greeting', 'reading', 'drinking', 'rest'],
};

export function requiredAssetNames(preset) {
  const poses = CHARACTER_POSES[preset];
  if (!poses) return [];
  const files = {
    writer: { idle: 'buddy-sprite.png', walk: 'buddy-walk.png' },
    frog: { idle: 'buddy-frog.png', walk: 'buddy-frog-walk.png' },
    juniper: { idle: 'buddy-juniper.png', walk: 'buddy-juniper-walk.png' },
  }[preset];
  return poses.map(pose => files[pose] || `poses/${preset}-${pose}.png`);
}