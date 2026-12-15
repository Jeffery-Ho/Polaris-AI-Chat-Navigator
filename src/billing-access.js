// Until a test deployment successfully initializes licensing, existing installs
// retain their current behavior. No Pro entitlement is invented during outages.
export function billingAllowsPlatform(view, platform) {
  if (!view?.available || view.fullAccess === true) return true;
  if (view.platforms?.includes(platform)) return true;
  return (view.platforms?.length || 0) < 2;
}

export function billingAllowsIndex(view, trialActive = false) {
  return !view?.available || view.fullAccess === true || Boolean(trialActive);
}
