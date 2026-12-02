'use strict';

// Main-process gate for the system-wide keyboard helper. The renderer explains
// and records consent, but it cannot start counting merely by calling IPC:
// the last persisted save must show completed setup, a seen privacy prompt,
// and an explicit opt-in. This keeps first launch, legacy-save confirmation,
// and the low-level helper in agreement.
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
