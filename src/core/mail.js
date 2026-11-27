/**
 * mail.js — reward-phase mail. Anticipation without distraction:
 * mail can ONLY arrive when no project is active (enforced here + UI).
 * Senders unlock secret outfits/rooms. Templates are curated, not AI.
 */

export const MAIL_SENDERS = [
  { id: 'cat', name: 'Miso the Café Cat', icon: '🐈', blurb: 'Judges your word count. Occasionally impressed.' },
  { id: 'librarian', name: 'Ms. Alder, Librarian', icon: '📚', blurb: 'Knows where the good robes are kept.' },
  { id: 'teacher', name: 'Mr. Okafor, Teacher', icon: '🎓', blurb: 'Sends encouragement and the occasional gold star.' },
  { id: 'boss', name: 'Your Boss (the kind one)', icon: '💼', blurb: 'Sends “great update!” emails. Rare, but real.' },
  { id: 'penpal', name: 'Pen Pal June', icon: '✉️', blurb: 'Writes back. Always asks how the project went.' },
  { id: 'squirrel', name: 'The Garden Squirrel', icon: '🐿️', blurb: 'Leaves acorns and cryptic compliments.' },
  { id: 'barista', name: 'Barista Theo', icon: '☕', blurb: 'Free refill for finishers. House rules.' },
  { id: 'editor', name: 'Editor Bea', icon: '🖋️', blurb: 'A real editor. She liked your ending.' },
];

const TEMPLATES = [
  { sender: 'cat', subject: 'word count', body: 'You finished. I watched the whole time. I am not impressed, but I am proud. — Miso 🐾', hint: 'Miso is more likely to correspond again if you write a short piece while having a higher writing quality level.' },
  { sender: 'cat', subject: 're: word count', body: 'The cola in the fridge is for you. You earned it. Do not share with the squirrel. — Miso', hint: 'Miso is more likely to correspond again if you write a short piece while having a higher writing quality level.' },
  { sender: 'librarian', subject: 'a quiet discovery', body: 'Dear writer, I found a robe in the restricted stacks with your name on it. It is yours if you want it. Come by the shop. — Ms. Alder', hint: 'Ms. Alder is more likely to correspond again if you write a fantasy short story targeting young adults.' },
  { sender: 'teacher', subject: 'well done', body: 'Finished another piece? That is real discipline. Keep going — one page at a time. — Mr. Okafor ⭐', hint: 'Mr. Okafor is more likely to correspond again if you write a school essay while having a higher writing quality level.' },
  { sender: 'boss', subject: 'great update!', body: 'Thanks for the clear update. This is exactly the kind of writing that makes work easier. — (the kind one)', hint: 'Your boss is more likely to correspond again if you write a work report targeting adults.' },
  { sender: 'penpal', subject: 're: your project', body: 'I read it twice! The middle part made me laugh out loud. What are you writing next? — June', hint: 'June is more likely to correspond again if you write a story snippet targeting young adults.' },
  { sender: 'squirrel', subject: 'acorn delivery', body: 'You wrote. I buried an acorn in your garden. Balance. — 🐿️', hint: 'The squirrel is more likely to correspond again if you write a hobby note.' },
  { sender: 'barista', subject: 'free refill', body: 'Finishers get a free refill. House rules. Come claim yours. — Theo ☕', hint: 'Theo is more likely to correspond again if you write a daily journal.' },
  { sender: 'editor', subject: 'your ending', body: 'That ending landed. Tighten one sentence and it sings. Proud of you. — Bea 🖋️', hint: 'Bea is more likely to correspond again if you write a blog post while having a higher writing quality level.' },
  { sender: 'librarian', subject: 'the astronaut suit', body: 'A donor left a suit here. It fits a writer who has been to the moon and back. The café cat knows the way. — Ms. Alder', hint: 'Ms. Alder is more likely to correspond again if you write a science fiction story targeting adults.' },
  { sender: 'cat', subject: 'psst', body: 'The cabin in the mountains has a fireplace and cola. I may have mentioned you. — Miso 🐾', hint: 'Miso is more likely to correspond again if you write a mystery short story.' },
  { sender: 'teacher', subject: 'keep the streak', body: 'Small daily writing beats big occasional writing. You are building something. — Mr. Okafor', hint: 'Mr. Okafor is more likely to correspond again if you write a daily journal.' },
];

export const SECRET_UNLOCKS = {
  librarian: { type: 'outfit', id: 'wizard' },
  cat: { type: 'outfit', id: 'astronaut' },
  barista: { type: 'room', id: 'cabin' },
};

/** Mail is only allowed in the reward phase (no active project). */
export function canReceiveMail(state) {
  return !state.activeProject || state.activeProject.status !== 'active';
}

/**
 * Maybe generate mail after a project completes.
 * @param {object} state - { activeProject, mail, ownedOutfits, ownedRooms }
 * @param {() => number} rng - injectable for tests (default Math.random)
 * @returns {{ mail: object|null, unlock: {type,id}|null }}
 */
export function maybeGenerateMail(state, rng = Math.random) {
  if (!canReceiveMail(state)) return { mail: null, unlock: null };
  if (rng() > 0.45) return { mail: null, unlock: null }; // 45% chance
  const tpl = TEMPLATES[Math.floor(rng() * TEMPLATES.length)];
  const sender = MAIL_SENDERS.find((s) => s.id === tpl.sender) || MAIL_SENDERS[0];
  const mail = {
    id: `mail-${Date.now()}-${Math.floor(rng() * 1e6)}`,
    senderId: sender.id,
    senderName: sender.name,
    senderIcon: sender.icon,
    subject: tpl.subject,
    body: tpl.body,
    hint: tpl.hint || '',
    receivedAt: new Date().toISOString(),
    read: false,
  };
  let unlock = null;
  const secret = SECRET_UNLOCKS[tpl.sender];
  if (secret) {
    const owned = secret.type === 'outfit' ? (state.ownedOutfits || []) : (state.ownedRooms || []);
    if (!owned.includes(secret.id)) unlock = secret;
  }
  return { mail, unlock };
}

export function unreadCount(mailList) {
  return (mailList || []).filter((m) => !m.read).length;
}
