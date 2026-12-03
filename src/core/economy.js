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
  { id: 'pajamas', name: 'Flannel Pajamas', icon: '🛌', price: 300, blurb: 'Maximum comfort. Zero shame.', secret: false },
  { id: 'apron', name: 'Baker Apron', icon: '👨‍🍳', price: 350, blurb: 'For writers who also bake. Or pretend to.', secret: false },
  { id: 'beanie', name: 'Chunky Beanie', icon: '🧶', price: 400, blurb: 'Warm head, warm words.', secret: false },
  { id: 'sweater', name: 'Fisherman Sweater', icon: '🧶', price: 600, blurb: 'Cable-knit. Smells faintly of the sea.', secret: false },
  { id: 'suit', name: 'Three-Piece Suit', icon: '🕴️', price: 900, blurb: 'For signing book deals (manifesting).', secret: false },
  { id: 'dress', name: 'Storyteller Dress', icon: '👗', price: 850, blurb: 'Twirls well during plot twists.', secret: false },
  { id: 'onesie', name: 'Dino Onesie', icon: '🦕', price: 700, blurb: 'Fearsome. Cozy. Unstoppable.', secret: false },
  { id: 'labcoat', name: 'Lab Coat', icon: '🥼', price: 800, blurb: 'For writers who treat words like experiments.', secret: false },
  { id: 'wizard', name: 'Wizard Robe', icon: '🧙', price: 0, blurb: 'Secret. Found via mail from a mysterious librarian.', secret: true },
  { id: 'astronaut', name: 'Astronaut Suit', icon: '🧑‍🚀', price: 0, blurb: 'Secret. The café cat knows a guy.', secret: true },
];

/** Buddy character presets — species/look. Changes the pixel buddy. */
export const BUDDY_PRESETS = [
  { id: 'writer', name: 'Writer', icon: '✍️', blurb: 'A thoughtful writer with ink on their fingers.', defaultName: 'Wren' },
  { id: 'juniper', name: 'Storyteller', icon: '📖', blurb: 'A gentle storyteller who always has one more tale.', defaultName: 'Juniper' },
  { id: 'cat', name: 'Cat', icon: '🐈', blurb: 'A cat who writes. Judges your word count.', defaultName: 'Miso' },
  { id: 'robot', name: 'Robot', icon: '🤖', blurb: 'A tiny robot. Types at 400 WPM (allegedly).', defaultName: 'Beep' },
  { id: 'ghost', name: 'Ghost', icon: '👻', blurb: 'A friendly ghost. Haunts your drafts (helpfully).', defaultName: 'Boo' },
  { id: 'frog', name: 'Frog', icon: '🐸', blurb: 'A frog with a novel to finish. Ribbit.', defaultName: 'Pond' },
];

export function getPreset(id) {
  return BUDDY_PRESETS.find((p) => p.id === id) || BUDDY_PRESETS[0];
}

/** Interior decorations — wide range, buy + place in your room. */
export const DECORATIONS = [
  { id: 'plant2', name: 'Potted Fern', icon: '🪴', price: 80, blurb: 'Thrives on neglect and encouragement.', slot: 'floor' },
  { id: 'poster', name: 'Motivational Poster', icon: '🖼️', price: 120, blurb: '“WRITE.” It works. Don’t ask how.', slot: 'wall' },
  { id: 'floorlamp', name: 'Floor Lamp', icon: '🛋️', price: 150, blurb: 'Warm light for late-night chapters.', slot: 'floor' },
  { id: 'rug', name: 'Cozy Rug', icon: '🧶', price: 100, blurb: 'For dramatic pacing back and forth.', slot: 'floor' },
  { id: 'mug', name: 'Lucky Mug', icon: '☕', price: 60, blurb: 'Coffee tastes 12% better from it.', slot: 'desk' },
  { id: 'books', name: 'Stack of Books', icon: '📚', price: 140, blurb: 'Reference, inspiration, and doorstops.', slot: 'desk' },
  { id: 'clock', name: 'Wall Clock', icon: '🕰️', price: 110, blurb: 'Tick. Tock. Write.', slot: 'wall' },
  { id: 'frame', name: 'Photo Frame', icon: '🖼️', price: 90, blurb: 'A photo of you, writing. Meta.', slot: 'wall' },
  { id: 'fairylights', name: 'Fairy Lights', icon: '✨', price: 180, blurb: 'Tiny stars. Big vibes.', slot: 'wall' },
  { id: 'catbed', name: 'Cat Bed', icon: '🐱', price: 130, blurb: 'For the café cat. He knows.', slot: 'floor' },
  { id: 'globe2', name: 'Desktop Globe', icon: '🌍', price: 160, blurb: 'Spin it when stuck. It helps. Science.', slot: 'desk' },
  { id: 'telescope', name: 'Telescope', icon: '🔭', price: 220, blurb: 'For stargazing between paragraphs.', slot: 'floor' },
  { id: 'guitar', name: 'Acoustic Guitar', icon: '🎸', price: 250, blurb: 'For writing songs about writing.', slot: 'wall' },
  { id: 'kettle', name: 'Tea Kettle', icon: '🫖', price: 140, blurb: 'Whistles when the draft is done. Probably.', slot: 'desk' },
  { id: 'candle', name: 'Scented Candle', icon: '🕯️', price: 70, blurb: 'Smells like a library. Allegedly.', slot: 'desk' },
  { id: 'cushion', name: 'Floor Cushion', icon: '🛏️', price: 75, blurb: 'For floor-sitting brainstorms.', slot: 'floor' },
  { id: 'typewriter', name: 'Vintage Typewriter', icon: '⌨️', price: 300, blurb: 'Ding! The return carriage is satisfying.', slot: 'desk' },
  { id: 'record', name: 'Vinyl Record', icon: '💿', price: 170, blurb: 'Lofi beats, physical edition.', slot: 'wall' },
];

export function getDecoration(id) {
  return DECORATIONS.find((d) => d.id === id) || DECORATIONS[0];
}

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

export function buyDecoration(state, decorationId) {
  const deco = getDecoration(decorationId);
  if (state.ownedDecorations.includes(decorationId)) return { state, ok: false, reason: 'already-owned' };
  if (!canAfford(state.coins, deco.price)) return { state, ok: false, reason: 'not-enough-coins' };
  return {
    state: { ...state, coins: state.coins - deco.price, ownedDecorations: [...state.ownedDecorations, decorationId], placedDecorations: [...state.placedDecorations, decorationId] },
    ok: true,
    reason: 'bought',
  };
}

export function toggleDecoration(state, decorationId) {
  if (!state.ownedDecorations.includes(decorationId)) return { state, ok: false, reason: 'not-owned' };
  const placed = state.placedDecorations.includes(decorationId)
    ? state.placedDecorations.filter((d) => d !== decorationId)
    : [...state.placedDecorations, decorationId];
  return { state: { ...state, placedDecorations: placed }, ok: true, reason: 'toggled' };
}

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
  return { coins: 0, ownedOutfits: ['hoodie'], outfit: 'hoodie', ownedRooms: ['nook'], room: 'nook', upgrades: defaultUpgrades(), ownedDecorations: [], placedDecorations: [] };
}
