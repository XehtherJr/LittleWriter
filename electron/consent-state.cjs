'use strict';

// Main-process gate for the system-wide keyboard helper. The renderer explains
// counting plainly and pre-selects it on the privacy step, but it cannot start
// counting merely by calling IPC: the last persisted save must show completed
// setup, a seen privacy explanation, and a recorded counting preference of
// true. This keeps first launch, legacy-save confirmation, and the
// low-level helper in agreement. Unchecking the box records false, and the
// helper will not start.
function consentStateFromSave(saved) {
  const setupComplete = saved?.onboardingDone === true;
  const privacySeen = saved?.setupPromptSeen === true;
  const optedIn = saved?.settings?.globalCounting === true;
  return {
    setupComplete,
    privacySeen,
    optedIn,
    canCount: setupComplete && privacySeen && optedIn,
  };
}

function countingRefusal(saved) {
  const state = consentStateFromSave(saved);
  if (state.canCount) return null;
  if (!state.setupComplete) return 'Finish meeting your companion before turning on background counting.';
  if (!state.privacySeen) return 'Confirm the privacy explanation before turning on background counting.';
  return 'Background counting is off. Turn it on in Settings when you are ready.';
}

module.exports = { consentStateFromSave, countingRefusal };
