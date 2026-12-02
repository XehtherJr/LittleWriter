'use strict';

// Main-process startup needs to decide whether to show the corner companion
// before the renderer has migrated an older save. Keep this small decision pure
// so it can be tested against historical save shapes.
function startupStateFromSave(saved) {
  return {
    exists: !!saved,
    // A save written before setup existed is a returning user. Only an
    // explicit false means the first-launch meeting is still required.
    complete: !!saved && saved.onboardingDone !== false,
    setupPromptSeen: saved?.setupPromptSeen === true,
    counting: saved?.settings?.globalCounting === true,
  };
}

module.exports = { startupStateFromSave };