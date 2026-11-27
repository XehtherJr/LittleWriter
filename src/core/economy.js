/**
 * economy.js — coins, outfits, work locations, upgrades.
 * Upgrades mirror the original game's loop:
 *  - Typing Speed: fewer keystrokes per word (2→1, etc.)
 *  - Writing Quality: higher sales multiplier
 *  - Scope Handling: unlocks bigger projects (Novella→Novel→…)
 * Locked previews stay visible (anticipation). Pure functions.
 */

export const UPGRADES = [
  { id: 'typingSpeed', name: 'Typing Speed', icon: '⌨️', maxLevel: 10, baseCost: 100, blurb: 'Fewer keystrokes per word. Buddy types faster.' },
  { id: 'writingQuality', name: 'Writing Quality', icon: '🖋️', maxLevel: 10, baseCost: 90, blurb: 'Better writing leads to higher sales.' },
  { id: 'scopeHandling', name: 'Scope Handling', icon: '📏', maxLevel: 15, baseCost: 250, blurb: 'Unlocks bigger, more ambitious projects.' },
];

export const OUTFITS = [
  { id: 'hoodie', name: 'Cozy Hoodie', icon: '🧥', price: 0, blurb: 'The starter look. Soft and ready.', secret: false },
  { id: 'scarf', name: 'Writer Scarf', icon: '🧣', price: 500, blurb: 'For dramatic late-night chapters.', secret: false },
  { id: 'cap', name: 'Backwards Cap', icon: '🧢', price: 530, blurb: 'Serious writer energy (allegedly).', secret: false },
  { id: 'glasses', name: 'Round Glasses', icon: '👓', price: 750, blurb: 'Instant credibility.', secret: false },
  { id: 'overalls', name: 'Denim Overalls', icon: '👖', price: 1000, blurb: 'For garden-room writing sessions.', secret: false },
  { id: 'tux', name: 'Tiny Tuxedo', icon: '🤵', price: 1500, blurb: 'For finishing a big project.', secret: false },
  { id: 'crown', name: 'Paper Crown', icon: '👑', price: 1100, blurb: 'Royalty, but make it homemade.', secret: false },
  { id: 'wizard', name: 'Wizard Robe', icon: '🧙', price: 0, blurb: 'Secret. Found via mail from a mysterious librarian.', secret: true },
  { id: 'astronaut', name: 'Astronaut Suit', icon: '🧑‍🚀', price: 0, blurb: 'Secret. The café cat knows a guy.', secret: true },
];

export const LOCATIONS = [
  { id: 'nook', name: 'Desk Nook', icon: '🪑', price: 0, blurb: 'Your first cozy corner. Desk, fridge, couch, window.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'] },
  { id: 'cafe', name: 'Coffee Shop', icon: '☕', price: 500, blurb: 'Espresso machine, murmur, and a cat that judges you kindly.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'espresso', 'cat'] },
  { id: 'library', name: 'Old Library', icon: '📖', price: 1200, blurb: 'Tall shelves, ladder, and suspiciously good reading light.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'ladder', 'globe'] },
  { id: 'garden', name: 'Windmill Flower Field', icon: '🌻', price: 2100, blurb: 'A remote location, spared from the war. Sunlight and birdsong.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'squirrel', 'birdbath'] },
  { id: 'loft', name: 'City Loft', icon: '🏙️', price: 2000, blurb: 'Big windows, rain on glass, skyline at night.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'rain', 'skyline'] },
  { id: 'cabin', name: 'Mountain Cabin', icon: '🏔️', price: 0, blurb: 'Fireplace, snow outside, cola in the fridge (always).', secret: true, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'fireplace', 'snow'] },
];

// Back-compat aliases (storage v1 used room/ownedRooms)
export const ROOMS = LOCATIONS;

export function defaultUpgrades() {
  return { typingSpeed: 1, writingQuality: 1, scopeHandling: 1 };
}

export function upgradeCost(upgradeId, currentLevel) {
  const def = UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return 0;
  if (currentLevel >= def.maxLevel) return Infinity;
  return def.baseCost * Math.pow(2, currentLevel - 1);
}

/** Keystrokes needed per word at a Typing Speed level. L1=5 … L5+=1. */
export function keystrokesPerWord(level) {
  return Math.max(1, 6 - Math.min(10, Math.max(1, level)));
}

/** Sales multiplier at a Writing Quality level. L1=1.0, +25%/level. */
export function salesMultiplier(level) {
  return 1 + (Math.min(10, Math.max(1, level)) - 1) * 0.25;
}

/** Max project word goal unlocked at a Scope Handling level. */
export function maxScopeWords(level) {
  const l = Math.min(15, Math.max(1, level));
  if (l >= 15) return 1000000;
  if (l >= 12) return 300000;
  if (l >= 9) return 200000;
  if (l >= 6) return 80000;
  if (l >= 3) return 25000;
  return 3000;
}

export function canAfford(coins, price) {
  return coins >= price;
}

export function getOutfit(id) {
  return OUTFITS.find((o) => o.id === id) || OUTFITS[0];
}

export function getLocation(id) {
  return LOCATIONS.find((r) => r.id === id) || LOCATIONS[0];
}
export const getRoom = getLocation;

export function buyOutfit(state, outfitId) {
  const outfit = getOutfit(outfitId);
  if (state.ownedOutfits.includes(outfitId)) return { state, ok: false, reason: 'already-owned' };
  if (outfit.secret && outfit.price === 0) return { state, ok: false, reason: 'secret' };
  if (!canAfford(state.coins, outfit.price)) return { state, ok: false, reason: 'not-enough-coins' };
  return {
    state: { ...state, coins: state.coins - outfit.price, ownedOutfits: [...state.ownedOutfits, outfitId], outfit: outfitId },
    ok: true,
    reason: 'bought',
  };
}

export function buyLocation(state, locationId) {
  const loc = getLocation(locationId);
  if (state.ownedRooms.includes(locationId)) return { state, ok: false, reason: 'already-owned' };
  if (loc.secret && loc.price === 0) return { state, ok: false, reason: 'secret' };
  if (!canAfford(state.coins, loc.price)) return { state, ok: false, reason: 'not-enough-coins' };
  return {
    state: { ...state, coins: state.coins - loc.price, ownedRooms: [...state.ownedRooms, locationId], room: locationId },
    ok: true,
    reason: 'bought',
  };
}
export const buyRoom = buyLocation;

export function buyUpgrade(state, upgradeId) {
  const def = UPGRADES.find((u) => u.id === upgradeId);
  if (!def) return { state, ok: false, reason: 'unknown' };
  const current = (state.upgrades && state.upgrades[upgradeId]) || 1;
  if (current >= def.maxLevel) return { state, ok: false, reason: 'maxed' };
  const cost = upgradeCost(upgradeId, current);
  if (!canAfford(state.coins, cost)) return { state, ok: false, reason: 'not-enough-coins' };
  return {
    state: { ...state, coins: state.coins - cost, upgrades: { ...state.upgrades, [upgradeId]: current + 1 } },
    ok: true,
    reason: 'bought',
    cost,
  };
}

export function defaultEconomy() {
  return { coins: 0, ownedOutfits: ['hoodie'], outfit: 'hoodie', ownedRooms: ['nook'], room: 'nook', upgrades: defaultUpgrades() };
}
