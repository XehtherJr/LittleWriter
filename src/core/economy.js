/**
 * economy.js — coins, outfits, rooms, skills. Productivity → reward loop.
 * Locked previews are visible (anticipation) but unbuyable until affordable.
 * Pure functions; UI owns rendering.
 */

export const SKILLS = [
  { id: 'focus', name: 'Focus', icon: '🎯', blurb: 'Keeps you (and buddy) on task. Boosts journal & essay rewards.' },
  { id: 'vocabulary', name: 'Vocabulary', icon: '📚', blurb: 'Fresher words. Boosts story, hobby & blog rewards.' },
  { id: 'clarity', name: 'Clarity', icon: '💎', blurb: 'Clearer sentences. Boosts report & email rewards.' },
  { id: 'discipline', name: 'Discipline', icon: '⏰', blurb: 'Shows up daily. Boosts every project a little.' },
];

export const OUTFITS = [
  { id: 'hoodie', name: 'Cozy Hoodie', icon: '🧥', price: 0, blurb: 'The starter look. Soft and ready.', secret: false },
  { id: 'scarf', name: 'Writer Scarf', icon: '🧣', price: 40, blurb: 'For dramatic late-night chapters.', secret: false },
  { id: 'cap', name: 'Backwards Cap', icon: '🧢', price: 60, blurb: 'Serious writer energy (allegedly).', secret: false },
  { id: 'glasses', name: 'Round Glasses', icon: '👓', price: 90, blurb: 'Instant credibility. +10% Focus XP.', secret: false },
  { id: 'overalls', name: 'Denim Overalls', icon: '👖', price: 140, blurb: 'For garden-room writing sessions.', secret: false },
  { id: 'tux', name: 'Tiny Tuxedo', icon: '🤵', price: 220, blurb: 'For finishing a 600-word blog post.', secret: false },
  { id: 'wizard', name: 'Wizard Robe', icon: '🧙', price: 320, blurb: 'Secret. Found via mail from a mysterious librarian.', secret: true },
  { id: 'astronaut', name: 'Astronaut Suit', icon: '🧑‍🚀', price: 450, blurb: 'Secret. The café cat knows a guy.', secret: true },
];

export const ROOMS = [
  { id: 'nook', name: 'Desk Nook', icon: '🪑', price: 0, blurb: 'Your first cozy corner. Desk, fridge, couch, window.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'] },
  { id: 'cafe', name: 'Coffee Shop', icon: '☕', price: 120, blurb: 'Espresso machine, murmur, and a cat that judges you kindly.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'espresso', 'cat'] },
  { id: 'library', name: 'Old Library', icon: '📖', price: 200, blurb: 'Tall shelves, ladder, and suspiciously good reading light.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'ladder', 'globe'] },
  { id: 'garden', name: 'Garden Studio', icon: '🌻', price: 280, blurb: 'Sunlight, birdsong, and a very judgmental squirrel.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'squirrel', 'birdbath'] },
  { id: 'loft', name: 'City Loft', icon: '🏙️', price: 380, blurb: 'Big windows, rain on glass, skyline at night.', secret: false, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'rain', 'skyline'] },
  { id: 'cabin', name: 'Mountain Cabin', icon: '🏔️', price: 500, blurb: 'Fireplace, snow outside, cola in the fridge (always).', secret: true, furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant', 'fireplace', 'snow'] },
];

export function xpForLevel(level) {
  // Level n → n requires 40*n XP (level 1→2 = 40, 2→3 = 80, ...)
  return 40 * level;
}

export function defaultSkills() {
  return { focus: { level: 1, xp: 0 }, vocabulary: { level: 1, xp: 0 }, clarity: { level: 1, xp: 0 }, discipline: { level: 1, xp: 0 } };
}

export function addXp(skills, skillId, amount) {
  const next = JSON.parse(JSON.stringify(skills));
  if (!next[skillId]) next[skillId] = { level: 1, xp: 0 };
  next[skillId].xp += Math.max(0, Math.round(amount));
  while (next[skillId].xp >= xpForLevel(next[skillId].level) && next[skillId].level < 10) {
    next[skillId].xp -= xpForLevel(next[skillId].level);
    next[skillId].level += 1;
  }
  return next;
}

export function skillLevel(skills, skillId) {
  return (skills && skills[skillId] && skills[skillId].level) || 1;
}

export function canAfford(coins, price) {
  return coins >= price;
}

export function getOutfit(id) {
  return OUTFITS.find((o) => o.id === id) || OUTFITS[0];
}

export function getRoom(id) {
  return ROOMS.find((r) => r.id === id) || ROOMS[0];
}

/** Shop state helpers (pure). */
export function buyOutfit(state, outfitId) {
  const outfit = getOutfit(outfitId);
  if (state.ownedOutfits.includes(outfitId)) return { state, ok: false, reason: 'already-owned' };
  if (!canAfford(state.coins, outfit.price)) return { state, ok: false, reason: 'not-enough-coins' };
  return {
    state: { ...state, coins: state.coins - outfit.price, ownedOutfits: [...state.ownedOutfits, outfitId], outfit: outfitId },
    ok: true,
    reason: 'bought',
  };
}

export function buyRoom(state, roomId) {
  const room = getRoom(roomId);
  if (state.ownedRooms.includes(roomId)) return { state, ok: false, reason: 'already-owned' };
  if (!canAfford(state.coins, room.price)) return { state, ok: false, reason: 'not-enough-coins' };
  return {
    state: { ...state, coins: state.coins - room.price, ownedRooms: [...state.ownedRooms, roomId], room: roomId },
    ok: true,
    reason: 'bought',
  };
}

export function defaultEconomy() {
  return { coins: 0, ownedOutfits: ['hoodie'], outfit: 'hoodie', ownedRooms: ['nook'], room: 'nook', skills: defaultSkills() };
}
