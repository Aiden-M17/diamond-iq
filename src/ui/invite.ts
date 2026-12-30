import { useEffect, useState } from 'react'

export const TOKEN = 'diamond-iq-invite'
/** Takes the invite out of the address bar at once, and keeps it only for this browser tab. */
export function catchInvite() { const m = location.hash.match(/^#\/join\?t=([A-Za-z0-9_-]{20,64})$/); if (!m) return; try { sessionStorage.setItem(TOKEN, m[1]!) } catch { /* the player can open the link again */ } history.replaceState(null, '', `${location.pathname}#/team`); dispatchEvent(new Event(TOKEN)) }
export const invite = () => { try { return sessionStorage.getItem(TOKEN) } catch { return null } }
export function useInvite(): [string | null, () => void] { const [t, set] = useState(invite); useEffect(() => { const f = () => set(invite()); addEventListener(TOKEN, f); return () => removeEventListener(TOKEN, f) }, []); return [t, () => { try { sessionStorage.removeItem(TOKEN) } catch { /* nothing stored */ } dispatchEvent(new Event(TOKEN)) }] }
