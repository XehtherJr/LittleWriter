import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canReceiveMail, maybeGenerateMail, unreadCount } from './mail.js';

test('mail blocked while project active', () => {
  assert.equal(canReceiveMail({ activeProject: { status: 'active' } }), false);
  assert.equal(canReceiveMail({ activeProject: null }), true);
  assert.equal(canReceiveMail({ activeProject: { status: 'completed' } }), true);
});

test('maybeGenerateMail returns null when blocked', () => {
  const r = maybeGenerateMail({ activeProject: { status: 'active' }, mail: [] }, () => 0);
  assert.equal(r.mail, null);
});

test('maybeGenerateMail can produce mail + secret unlock', () => {
  // rng 0 → always "yes", picks first template (cat → astronaut secret)
  const r = maybeGenerateMail({ activeProject: null, mail: [], ownedOutfits: ['hoodie'], ownedRooms: ['nook'] }, () => 0);
  assert.ok(r.mail);
  assert.equal(r.mail.senderId, 'cat');
  assert.deepEqual(r.unlock, { type: 'outfit', id: 'astronaut' });
});

test('unreadCount counts unread', () => {
  assert.equal(unreadCount([{ read: false }, { read: true }, { read: false }]), 2);
});
