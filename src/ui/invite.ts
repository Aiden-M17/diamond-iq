export const TOKEN = 'diamond-iq-invite'
/** Takes the invite out of the address bar at once, and keeps it only for this browser tab. */
export function catchInvite() { const m = location.hash.match(/^#\/join\?t=([A-Za-z0-9_-]{20,64})$/); if (!m) return; try { sessionStorage.setItem(TOKEN, m[1]!) } catch { /* the player can open the link again */ } history.replaceState(null, '', `${location.pathname}#/team`) }
export const invite = () => { try { return sessionStorage.getItem(TOKEN) } catch { return null } }
