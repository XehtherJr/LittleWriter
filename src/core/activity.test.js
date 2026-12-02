import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  createSession, noteWriting, beginBreak, endBreak, greet, tickActivity,
  activityView, OUTING_ACTIVITIES, DESK_ACTIVITIES,
} from './activity.js';
import { createRestTimer } from './restTimer.js';

const T0 = Date.parse('2026-11-27T12:00:00Z');
const roomContext = (overrides = {}) => ({
  room: 'nook',
  furniture: ['desk', 'fridge', 'couch', 'window', 'bookshelf', 'plant'],
  restTimer: createRestTimer(),
  ...overrides,
});

test('one activity view keeps typing pose, position and caption together', () => {
  const context = roomContext();
  let session = createSession(T0, () => 0.5);
  const idle = activityView(session, context, T0);
  assert.equal(idle.atDesk, true);
  assert.equal(idle.pose, 'idle');
  assert.match(idle.caption, /desk is yours/);

  session = noteWriting(session, context, T0, 6, () => 0).session;
  const writing = activityView(session, context, T0 + 100);
  assert.equal(writing.atDesk, true);
  assert.equal(writing.typing, true);
  assert.equal(writing.pose, 'writing');
  assert.equal(writing.caption, session.writingLine);
  assert.ok(writing.caption.length > 0);

  const settled = activityView(session, context, T0 + 1500);
  assert.equal(settled.typing, false);
  assert.equal(settled.pose, 'idle');
});

test('a break travels to real furniture and returns without teleporting', () => {
  const context = roomContext();
  let session = createSession(T0, () => 0.5);
  let started = beginBreak(session, context, T0);
  session = started.session;
  const resting = { ...context, restTimer: started.restTimer };

  const leaving = activityView(session, resting, T0 + 100);
  assert.equal(leaving.onBreak, true);
  assert.equal(leaving.journey.phase, 'travel');
  assert.ok(['walk', 'walk2'].includes(leaving.pose));
  assert.match(leaving.caption, /break|drink|feet|page|world|water|warm/i);

  const arrived = activityView(session, resting, T0 + 1600);
  assert.equal(arrived.journey.phase, 'activity');
  assert.equal(arrived.journey.station, 'fridge');
  assert.notEqual(arrived.pose, 'walk');

  // Next rest chapter begins where the previous one ended.
  const endOfFirst = activityView(session, resting, T0 + 19999).journey;
  const startOfSecond = activityView(session, resting, T0 + 20000).journey;
  assert.ok(Math.abs(startOfSecond.x - endOfFirst.x) <= 2, 'rest transition must be continuous');
  assert.equal(startOfSecond.station, 'couch');

  const ended = endBreak(session, resting, T0 + 21000);
  session = ended.session;
  const returning = activityView(session, { ...context, restTimer: ended.restTimer }, T0 + 21100);
  assert.ok(['walk', 'walk2'].includes(returning.pose));
  assert.match(returning.caption, /Back to our little pages/);
  const home = activityView(session, { ...context, restTimer: ended.restTimer }, T0 + 23000);
  assert.equal(home.atDesk, true);
  assert.equal(home.pose, 'idle');
});

test('writing during a break brings the companion home and restarts work', () => {
  const context = roomContext();
  let session = createSession(T0, () => 0.5);
  const started = beginBreak(session, context, T0);
  session = started.session;
  const resting = { ...context, restTimer: started.restTimer };
  const away = activityView(session, resting, T0 + 1600);
  assert.notEqual(away.journey.x, 100);

  const result = noteWriting(session, resting, T0 + 2000, 3, () => 0);
  session = result.session;
  assert.equal(result.restTimer.phase, 'working');
  assert.equal(session.behavior, null);
  assert.equal(session.returnFrom, away.journey.x); // captured from the actual rest position
  const view = activityView(session, { ...context, restTimer: result.restTimer }, T0 + 2100);
  assert.equal(view.journey.phase, 'travel');
  assert.match(view.caption, /Back to our little pages/);
});

test('greetings always produce an immediate visible and textual response', () => {
  const context = roomContext();
  let session = createSession(T0, () => 0.5);
  session.behavior = { ...OUTING_ACTIVITIES[0], startedAt: T0 - 1000 };
  const result = greet(session, context, T0, () => 0);
  session = result.session;
  const view = activityView(session, context, T0 + 100);
  assert.equal(session.behavior, null);
  assert.equal(view.greeting, true);
  assert.equal(view.pose, 'greeting');
  assert.equal(view.caption, result.caption);
  assert.match(view.caption, /hello|Hi there|There you are/i);
});

test('autonomous behavior waits for quiet and uses the selected desk pose', () => {
  const context = roomContext();
  let session = createSession(T0, () => 0.99);
  session.nextBehaviorAt = T0 - 1;
  session.lastWritingAt = T0 - 60000;
  const result = tickActivity(session, context, T0, () => 0.99);
  session = result.session;
  assert.ok(session.behavior);
  assert.ok(DESK_ACTIVITIES.some(item => item.id === session.behavior.id));
  const view = activityView(session, context, T0 + 100);
  assert.equal(view.caption, session.behavior.line);
  assert.notEqual(view.pose, 'walk');

  const finished = tickActivity(session, context, T0 + session.behavior.durationMs + 1, () => 0.99);
  assert.equal(finished.session.behavior, null);
});

test('autonomous outings stay on stations that exist in the current room', () => {
  const context = roomContext();
  let session = createSession(T0, () => 0);
  session.nextBehaviorAt = T0 - 1;
  session.lastWritingAt = T0 - 60000;
  const result = tickActivity(session, context, T0, () => 0);
  session = result.session;
  assert.equal(session.behavior.id, 'couch-rest');
  const walking = activityView(session, context, T0 + 200);
  assert.equal(walking.journey.phase, 'travel');
  assert.ok(['walk', 'walk2'].includes(walking.pose));
  const there = activityView(session, context, T0 + 1500);
  assert.equal(there.journey.station, 'couch');
  assert.equal(there.pose, 'rest');
  assert.equal(there.caption, session.behavior.line);
});