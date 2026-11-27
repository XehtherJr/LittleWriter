/** Small, hand-written moments unlocked by writing and decorating. No network or AI. */
export const MOMENTS = [
  { id: 'hello', title: 'An introduction', line: 'I saved you the good chair. It squeaks less.', when: () => true },
  { id: 'first-project', title: 'The first page', line: 'You finished something. I’m keeping the scrap paper from today.', when: s => s.stats.projectsPublished >= 1 },
  { id: 'habit', title: 'A familiar routine', line: 'I left the lamp on for you. I thought you might come back.', when: s => s.stats.bestStreak >= 3 },
  { id: 'coffee', title: 'The lucky mug', line: 'That’s my writing mug. Well, ours now. Careful—the handle’s warm.', when: s => s.placedDecorations.includes('mug') },
  { id: 'books', title: 'Margins', line: 'I marked a page for you. Not because it was useful. I just liked it.', when: s => s.placedDecorations.includes('books') },
  { id: 'cat', title: 'A visitor', line: 'The cat has claimed the bed. I suppose we work for the cat now.', when: s => s.placedDecorations.includes('catbed') },
  { id: 'garden', title: 'The garden', line: 'I found a quiet corner here. Come see it on our next break.', when: s => s.room === 'garden' },
  { id: 'wizard', title: 'A little magic', line: 'The robe has pockets! I can fit three pencils and a biscuit in here.', when: s => s.ownedOutfits.includes('wizard') },
];

export function availableMoments(save) {
  return MOMENTS.filter(m => m.when(save));
}
export function unseenMoments(save) {
  const seen = save.seenMoments || [];
  return availableMoments(save).filter(m => !seen.includes(m.id));
}
export function nextMoment(save) {
  return unseenMoments(save)[0] || null;
}
