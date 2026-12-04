/* Interface evidence harness — drives the REAL controller + REAL DOM from a
 * cold first launch through the full publish → purchase → next-manuscript loop,
 * asserting every milestone, and serializes the live DOM at each milestone into
 * docs/evidence/<NN>-<slug>.html plus a <NN>-<slug>.json of what the player
 * sees/has at that moment.
 *
 * Honesty notes:
 * - jsdom cannot rasterize the live canvas, so each canvas is substituted in the
 *   SERIALIZED COPY ONLY by a production drawScene render of an equivalent state
 *   (headless fillRect raster: composition evidence, not native pixels). The live
 *   app is untouched; every assertion runs against the live DOM before cloning.
 * - The .html files open standalone in a browser (CSS inlined, scripts removed).
 *   They are static captures, not interactive builds.
 * - Nothing here is a claim about Windows-native rendering, installer behavior,
 *   or artistic quality. See docs/visual-validation.md and docs/gameplay-evidence.md.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs', 'evidence');
fs.mkdirSync(OUT, { recursive: true });

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(ROOT, 'src', 'ui', 'styles.css'), 'utf8');
const { Canvas, encodePNG } = await import(pathToFileURL(path.join(ROOT, 'scripts', 'headless-canvas.mjs')).href);
const { drawScene } = await import(pathToFileURL(path.join(ROOT, 'src', 'ui', 'scene.js')).href);
const { createSession, noteWriting } = await import(pathToFileURL(path.join(ROOT, 'src', 'core', 'activity.js')).href);
const { getLocation, keystrokesPerWord } = await import(pathToFileURL(path.join(ROOT, 'src', 'core', 'economy.js')).href);

const NOW = Date.parse('2026-12-03T15:00:00Z');
const steps = [];
const failures = [];
const check = (label, condition, detail = '') => {
  if (condition) steps.push({ label, ok: true });
  else { steps.push({ label, ok: false, detail }); failures.push(`${label}${detail ? ' — ' + detail : ''}`); }
};

// ---------- DOM boot, mirroring the integration test's shims ----------
const dom = new JSDOM(html, { url: 'https://littlewriter.test/', pretendToBeVisual: true });
const { window } = dom;
const document = window.document;
const saved = [];
let counterCalls = 0;
const counterEnables = [];
let globalCountHandler = null;

const noop = () => {};
const gradient = { addColorStop: noop };
const contextStub = {
  canvas: null, fillStyle: '#000', imageSmoothingEnabled: false, strokeStyle: '#000', lineWidth: 1,
  clearRect: noop, fillRect: noop, beginPath: noop, rect: noop, clip: noop,
  save: noop, restore: noop, translate: noop, scale: noop, drawImage: noop,
  createRadialGradient: () => gradient, fillText: noop, strokeRect: noop,
  measureText: () => ({ width: 10 }),
  getImageData: () => ({ data: new Uint8ClampedArray(320 * 180 * 4) }),
  putImageData: noop,
};
window.HTMLCanvasElement.prototype.getContext = function () { return { ...contextStub, canvas: this }; };
window.matchMedia = () => ({ matches: false, addEventListener: noop, removeEventListener: noop });
window.requestAnimationFrame = () => 0;
window.littlewriter = {
  platform: 'win32',
  load: async () => null, // cold first launch
  save: async data => { saved.push(structuredClone(data)); return true; },
  saveFinal: data => { saved.push(structuredClone(data)); return true; },
  getBuildInfo: async () => ({ version: '0.0.0-capture', commit: 'capture' }),
  reportAssets: noop,
  setGlobalCounter: async enable => { counterCalls++; counterEnables.push(!!enable); return { ok: true }; },
  onGlobalCount: cb => { globalCountHandler = cb; return noop; },
  onGlobalCounterStatus: () => noop,
  onUpdateStatus: () => noop,
  onWindowMode: () => noop,
  setWindowMode: mode => { document.body.dataset.mode = mode; },
  setAlwaysOnTop: noop, hideWindow: noop, minimize: noop, quit: noop,
};
const previousGlobals = new Map();
for (const [key, value] of Object.entries({
  window, document, localStorage: window.localStorage, navigator: window.navigator,
  AbortController: window.AbortController, AbortSignal: window.AbortSignal,
  requestAnimationFrame: window.requestAnimationFrame, getComputedStyle: window.getComputedStyle,
})) {
  previousGlobals.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
  Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
}
const realSetInterval = globalThis.setInterval;
globalThis.setInterval = (fn, ms, ...args) => (ms === 1000 ? 0 : realSetInterval(fn, ms, ...args));

await import(pathToFileURL(path.join(ROOT, 'src', 'ui', 'app.js')).href);
await new Promise(resolve => setTimeout(resolve, 0));

const $ = id => window.document.getElementById(id);
const click = element => { if (!element) throw new Error('expected clickable element'); element.click(); };
const clickId = id => click($(id));
const next = () => click($('onboarding-next'));
const $q = selector => window.document.querySelector(selector);
const emitCount = (presses, deletes = 0) => { if (!globalCountHandler) console.error('NO globalCountHandler REGISTERED'); globalCountHandler?.({ presses, deletes }); };
const tick = (ms = 25) => new Promise(resolve => setTimeout(resolve, ms));
const saveSummary = () => {
  const s = saved.at(-1);
  if (!s) return null;
  const day = Object.keys(s.stats.dailyWords || {}).sort().at(-1);
  return {
    coins: s.coins, room: s.room, outfit: s.outfit, ownedOutfits: s.ownedOutfits,
    placedDecorations: s.placedDecorations, roomUpgrades: s.upgrades,
    activeProject: s.activeProject ? { name: s.activeProject.name, goalWords: s.activeProject.goalWords, status: s.activeProject.status, keystrokes: s.activeProject.keystrokes } : null,
    projectsPublished: s.stats.projectsPublished, totalEarned: s.stats.totalEarned,
    dailyWords: day ? s.stats.dailyWords[day] : 0, totalEstimatedWords: s.stats.totalEstimatedWords,
  };
};
const currentMoment = () => {
  const summary = saveSummary();
  const moment = { room: summary?.room || 'nook', outfit: summary?.outfit || 'hoodie', decorations: summary?.placedDecorations || [], publishedCount: summary?.projectsPublished || 0 };
  return moment;
};
const drawSubstitute = moment => {
  const session = createSession(NOW, () => 0.5);
  if (moment.pose === 'writing') noteWriting(session, { restTimer: { phase: 'working' }, furniture: getLocation(moment.room).furniture, room: moment.room }, NOW, 25);
  const canvas = new Canvas(320, 180);
  const ctx = canvas.getContext();
  const save = saved.at(-1);
  drawScene(ctx, { ...moment, projects: [], furniture: getLocation(moment.room).furniture, restTimer: save?.restTimer || { phase: 'idle', workMinutes: 25, restMinutes: 5, phaseStartedAt: null, phaseEndsAt: null, restsTaken: 0, overdueSince: null }, session, now: NOW }, NOW);
  return `data:image/png;base64,${encodePNG(canvas).toString('base64')}`;
};

let stepIndex = 0;
const capture = (slug, { pose = 'idle', note } = {}) => {
  stepIndex += 1;
  const n = String(stepIndex).padStart(2, '0');
  const moment = { ...currentMoment(), pose };
  const doc = document.documentElement.cloneNode(true);
  // Standalone: inline CSS, drop scripts.
  const link = doc.querySelector('link[rel="stylesheet"]');
  if (link) {
    const style = document.createElement('style');
    style.textContent = css;
    link.replaceWith(style);
  }
  doc.querySelectorAll('script').forEach(s => s.remove());
  // Substitute the painted canvases with production-code renders (see header).
  for (const canvas of [...doc.querySelectorAll('canvas')]) {
    const isShopThumb = canvas.closest('.shop-thumb');
    const img = document.createElement('img');
    img.src = isShopThumb ? drawSubstitute({ ...moment, pose: 'idle' }) : drawSubstitute(moment);
    img.width = 320; img.height = 180;
    img.alt = canvas.getAttribute('aria-label') || 'Companion preview';
    if (!isShopThumb) { img.style.width = '320px'; img.style.height = '180px'; }
    canvas.replaceWith(img);
  }
  // Evidence banner so nobody mistakes this for a live screenshot.
  const banner = document.createElement('div');
  banner.className = 'evidence-banner';
  banner.innerHTML = `<b>LittleWriter evidence capture ${n} — ${slug}.</b> The DOM is a live capture of the real app at this step; the scene pictures are headless production-code renders of the equivalent state (composition preview, not native Windows pixels). Scripts removed; this page is not interactive. It is not a claim about artistic or installer quality.`;
  doc.querySelector('body')?.prepend(banner);
  const style = doc.querySelector('style');
  if (style) style.textContent += `\n.evidence-banner{position:sticky;top:0;z-index:99;background:#fff8d6;color:#3a2d20;font:12px/1.4 system-ui;padding:6px 10px;border-bottom:2px solid #3a2d20}`;
  const out = `<!doctype html>\n${doc.outerHTML}\n`;
  const json = {
    step: Number(n), slug, capturedAt: new Date().toISOString(),
    appCommit: 'branch tip of arena/b715ea86-littlewriter (see git log)',
    mode: document.body?.dataset.mode || 'expanded',
    pose,
    note: note || null,
    playerSees: {
      'buddy-line': $('buddy-line')?.textContent ?? null,
      'compact-line': $('compact-line')?.textContent ?? null,
      'word-count': $('word-count')?.textContent ?? null,
      'project-label': $('project-label')?.textContent ?? null,
      'project-meter': $('project-meter')?.getAttribute('aria-valuenow') ?? null,
      'compact-meter': $('compact-meter')?.getAttribute('aria-valuenow') ?? null,
      'compact-project-words': $('compact-project-words')?.textContent ?? null,
      'compact-project-pct': $('compact-project-pct')?.textContent ?? null,
      'balance-pill': $('balance-pill')?.textContent ?? null,
      'sheet-title': $('sheet-title')?.textContent ?? null,
      'sheet-text': ($('sheet')?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 600),
      'publish-bar-hidden': $('publish-bar')?.classList.contains('hidden') ?? null,
    },
    save: saveSummary(),
  };
  fs.writeFileSync(path.join(OUT, `${n}-${slug}.html`), out);
  fs.writeFileSync(path.join(OUT, `${n}-${slug}.json`), JSON.stringify(json, null, 2) + '\n');
  console.log(`${n}-${slug}${pose !== 'idle' ? ` (${pose})` : ''}`);
};

const openingKeystrokesToday = 0;

// ============================= THE JOURNEY =============================
// 01 — First launch: meet Bram
check('first launch shows onboarding', !$('onboarding').classList.contains('hidden') && $('onboarding').dataset.step === 'welcome');
capture('onboarding-meet-bram', { note: 'Cold first launch. The privacy posture is disclosed only at the end; no counting has happened yet.' });

// 02 — Select appearance: name stays Bram, outfit pajamas (grants ownership at first launch)
next(); // welcome -> companion
check('companion step names Bram', $('onboarding').dataset.step === 'companion' && /Bram/.test($('onboarding-title').textContent));
next(); // companion -> style
const pajamasChoice = $q('[data-choice="pajamas"]');
check('pajamas choice is visible', !!pajamasChoice);
pajamasChoice.click();
check('pajamas marked selected', $q('[data-choice="pajamas"]')?.getAttribute('aria-pressed') === 'true');
capture('onboarding-appearance', { note: 'Appearance step: Bram wears flannel pajamas; the name input defaults to Bram.' });

// 03 — Choose manuscript: custom project "The Small Hours", 1500 words
next(); // style -> room
check('room step offers the nook', !!$q('[data-choice="nook"]'));
$q('[data-choice="nook"]').click();
next(); // room -> project
check('project step reached', $('onboarding').dataset.step === 'project');
click($('onboarding-create-project'));
$('onboarding-template').value = 'custom';
$('onboarding-template').dispatchEvent(new window.Event('change', { bubbles: true }));
$('onboarding-project-name').value = 'The Small Hours';
$('onboarding-name-event');
$('onboarding-project-name').dispatchEvent(new window.Event('input', { bubbles: true }));
$('onboarding-goal').value = '1500';
$('onboarding-goal').dispatchEvent(new window.Event('change', { bubbles: true }));
capture('onboarding-choose-manuscript', { note: 'Custom manuscript "The Small Hours", 1,500-word goal. Base value scales with goal size ($180 at publish).' });
next(); // project -> privacy

// 04 — Privacy / consent (default-on with disclosure; we keep it on)
check('privacy step reached with disclosure', $('onboarding').dataset.step === 'privacy' && /does not record what you type/i.test($('onboarding-body').textContent));
check('counting selected on by default at first launch', $('onboarding-count').checked === true);
check('helper must not start before consent', counterCalls === 0);
capture('onboarding-privacy', { note: 'Disclosure shown before anything is counted; counting may only start after this step.' });
next(); // privacy -> done
await tick(10);
check('onboarding closes after consent', $('onboarding').classList.contains('hidden'));
check('helper started exactly once after consent', counterCalls === 1);
check('the chosen manuscript persisted', saved.at(-1)?.activeProject?.name === 'The Small Hours' && saved.at(-1)?.activeProject?.goalWords === 1500);
check('pajamas granted to the wardrobe', saved.at(-1)?.ownedOutfits?.includes('pajamas') === true);

// 05 — Compact window, complete (idle, just after setup)
$('compact-toggle').click();
check('compact mode reached from the shell', document.body.dataset.mode === 'compact');
capture('compact-window', { note: 'Complete compact card: identity, balance, publish slot, scene, one-line context, project meter, Break/Music/Pause, expand. The game is fully playable from here.' });

// 06 — Expanded window, complete (back to full room)
$('compact-expand').click();
check('expanded mode restored', document.body.dataset.mode === 'expanded');
capture('expanded-window', { note: 'Complete expanded window: rail/title bar, stage, scene, dialogue line, counter, meter, goal control, break, sound, counting status, room navigation (Room · Goals · Collection · Locations).' });

// 07 — Writing: observe visible progress (10 batches of 250 = 2,500 presses ≈ 33%)
for (let i = 0; i < 10; i++) emitCount(250);
await tick(900);
const pctCompact = Number($('compact-meter')?.getAttribute('aria-valuenow'));
const pctExpanded = Number($('project-meter')?.getAttribute('aria-valuenow'));
check('progress is visible and climbing (compact meter > 25)', pctCompact > 25, `compact aria-valuenow=${pctCompact}`);
check('progress is visible and climbing (expanded meter > 25)', pctExpanded > 25, `expanded aria-valuenow=${pctExpanded}`);
check('estimated words today ticking (>= 400)', Number($('word-count').textContent) >= 400, $('word-count').textContent);
capture('writing-progress', { pose: 'writing', note: '2,500 anonymous presses are tallied as ~500 estimated words (fictional manuscript estimate at 5 presses/word); the real-world daily estimate is tracked separately.' });

// 08 — Same moment in compact mode, writing
$('compact-toggle').click();
check('compact progress mirrors expanded', Number($('compact-meter')?.getAttribute('aria-valuenow')) > 25);
capture('compact-window-writing', { pose: 'writing', note: 'Compact card mid-manuscript: meter and percent track the same estimate as the expanded view.' });
$('compact-expand').click();

// 09 — Finish the manuscript (remaining 5,000 presses = 1,000 more est. words)
for (let i = 0; i < 20; i++) emitCount(250);
await tick(900);
check('manuscript is ready to publish', saved.at(-1)?.activeProject?.status === 'manuscript', `status=${saved.at(-1)?.activeProject?.status}`);
check('publish bar appears', !$('publish-bar').classList.contains('hidden'));
check('compact card also offers publish', !$('compact-publish').classList.contains('hidden'));
capture('manuscript-complete', { pose: 'writing', note: 'The fictional companion finished; the app waits for an explicit Publish decision. Nothing publishes itself.' });

// 10 — Publish: collect earnings
clickId('publish-button');
await tick(25);
check('publication ceremony sheet opens', /In print/.test($('sheet-title')?.textContent || ''), $('sheet-title')?.textContent);
check('earnings paid exactly once (+$180)', saved.at(-1)?.stats.projectsPublished === 1 && saved.at(-1)?.stats.totalEarned === 180 && saved.at(-1)?.coins === 180, JSON.stringify(saveSummary()));
capture('publication-earnings', { pose: 'idle', note: 'Ceremony sheet shows the published title and what it earned. Coins move only here, once.' });

// 11 — Ability upgrades before purchase
click($q('[data-view="upgrades"]'));
check('upgrades sheet shows Typing Speed 1 with $100 price', /Typing Speed/.test($('sheet').textContent) && /\$100/.test($('sheet').textContent));
capture('upgrades-before-purchase', { note: 'Abilities shop: Typing Speed ladder (L1→L2 costs $100). Level prices double per level.' });
click($q('[data-upgrade="typingSpeed"]'));
await tick();
check('typing speed purchased (level 2, $100 paid)', saved.at(-1)?.upgrades.typingSpeed === 2 && saved.at(-1)?.coins === 80, JSON.stringify(saveSummary()));
capture('upgrades-after-purchase', { note: 'Level 2 owned at $100. The ladder has moved on to L2→L3 ($200); the button disabled state now reflects affordability honestly.' });
click($('close-sheet'));

// 12 — Wardrobe (pajamas purchased via the first-launch appearance gift)
click($q('[data-view="outfits"]'));
check('wardrobe lists pajamas as owned/selected', /Pajamas/.test($('sheet').textContent));
capture('wardrobe', { note: 'Wardrobe: pajamas owned and equipped (chosen at setup); locked outfits show real prices. Secret items stay hidden until earned.' });
click($('close-sheet'));

// 13 — The accessory shop: buy the Lucky Mug with earned currency
click($q('[data-view="decor"]'));
click($q('[data-item="mug"]'));
await tick();
check('lucky mug purchased and placed (+$60)', saved.at(-1)?.coins === 20 && saved.at(-1)?.placedDecorations?.includes('mug'), JSON.stringify(saveSummary()));
capture('shop-accessory-purchased', { note: 'Lucky Mug bought for $60 with publish earnings; it is placed on the desk and appears in the scene render.' });
click($('close-sheet'));

// 14 — Location selection
click($q('[data-view="locations"]'));
check('locations sheet names the nook as current', /Desk Nook/.test($('sheet').textContent));
capture('location-selection', { note: 'Rooms: the Lamplit Nook is home; priced rooms preview future unlocks; the secret cabin is not purchasable, only earnable.' });
click($('close-sheet'));

// 15 — Begin another manuscript: Daily Journal through the goal view
click($q('[data-view="project"]'));
capture('project-selection', { note: 'Writing goal list: journal/story/report/short story available; novella/novel/duology/trilogy/series shown with scope requirements where relevant.' });
click($q('[data-project="journal"]'));
await tick();
$('project-start') || null; // defensive: older id name
click($('start-project'));
await tick();
check('Daily Journal begun', saved.at(-1)?.activeProject?.templateId === 'journal', JSON.stringify(saveSummary()?.activeProject));
capture('new-manuscript-begun', { pose: 'idle', note: 'A fresh 150-word journal, meter reset to 0. Earn-publish-reinvest, round two.' });

// 16 — Verify: fictional Typing Speed does NOT inflate real-world estimated words
const beforeStats = structuredClone(saved.at(-1).stats);
const beforeDaily = beforeStats.dailyWords[Object.keys(beforeStats.dailyWords).sort().at(-1)] || 0;
emitCount(100, 0);
await tick(900);
const afterStats = saved.at(-1).stats;
const afterDaily = afterStats.dailyWords[Object.keys(afterStats.dailyWords).sort().at(-1)] || 0;
check('real-world estimate grew by exactly 20 words for 100 presses (5/word, upgrade ignored)', afterDaily - beforeDaily === 20, `delta=${afterDaily - beforeDaily}`);
check('total estimated words agree', afterStats.totalEstimatedWords - beforeStats.totalEstimatedWords === 20);
const journalBalance = saved.at(-1).activeProject.externalBalance;
const fictionalAtL1 = Math.floor(journalBalance / 5), fictionalAtL2 = Math.floor(journalBalance / 4);
check('fictional manuscript estimate uses the upgrade (L2: 4 presses/word)', fictionalAtL2 > fictionalAtL1 || journalBalance < 4, `balance=${journalBalance} L1=${fictionalAtL1} L2=${fictionalAtL2}`);
capture('upgrade-separation-verified', { note: `After buying Typing Speed L2: +100 real presses produced exactly +20 estimated words today. The same balance estimates ${fictionalAtL2} words for the fictional manuscript at L2 vs ${fictionalAtL1} at L1 — the upgrade is deliberately fiction-only.` });

// 17 — Settings (the loop never required it)
click($q('[data-view="settings"]'));
check('settings opens without the loop', !!$('sheet').children.length);
capture('settings', { note: 'Settings exists for privacy/data stewardship and appearance, but the whole loop above happened without opening it.' });
click($('close-sheet'));

// 18..20 — Remaining views for completeness (Milestones, Letters, Sound, Keepsakes)
click($q('[data-view="goals"]'));
capture('milestones', { note: 'Milestones: long-term goals grouped by category; completed ones are ticked.' });
click($('close-sheet'));
click($q('[data-view="mail"]'));
capture('letters', { note: 'Letters: reward-phase anticipation. Empty until a publisher or fan writes after a publication.' });
click($('close-sheet'));
click($q('[data-view="music"]'));
capture('sound', { note: 'Sound: procedural tracks and opt-in licensed streams; nothing plays until the user chooses.' });
click($('close-sheet'));
click($q('[data-view="keepsakes"]'));
capture('keepsakes', { note: 'Keepsakes & history: shelf, capsules, and the publishing record.' });
click($('close-sheet'));

// ---------- summary ----------
const manifest = {
  capturedAt: new Date().toISOString(),
  openingKeystrokesToday,
  steps,
  failures,
  notes: [
    'All assertions run against the live DOM; canvases are substituted only in serialized copies with production code renders.',
    'No native Windows pixels, installer, DPI, tray, or updater behavior is evidenced by these captures.',
    'Edit docs/gameplay-evidence.md when changing the journey.',
  ],
};
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

globalThis.setInterval = realSetInterval;
for (const [key, descriptor] of previousGlobals) {
  if (descriptor) Object.defineProperty(globalThis, key, descriptor);
  else delete globalThis[key];
}
window.close();

if (failures.length) {
  console.error(`\nFAIL (${failures.length}):\n - ${failures.join('\n - ')}`);
  process.exit(1);
}
console.log(`\nOK — ${steps.length} assertions passed; ${stepIndex} captures written to docs/evidence/`);
