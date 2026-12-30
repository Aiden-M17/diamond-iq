import { createContext, useContext, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react'
import { derive, type Store } from '../storage/store.ts'

const Ctx = createContext<Store | null>(null)
export function useStore(): Store { const s = useContext(Ctx); if (!s) throw new Error('No store'); return s }
export function useApp() { const store = useStore(); const s = useSyncExternalStore(store.subscribe, store.get); const minute = useMinute(); const { timeZone, hour } = store.settings; const d = useMemo(() => derive(s, { timeZone, hour, weekday: 6 }, store.now()), [s, timeZone, hour, minute]); return { store, s, d, v: s.values } } // eslint-disable-line react-hooks/exhaustive-deps -- minute refreshes the clock
function useMinute() { const [n, set] = useState(0); useEffect(() => { const t = setInterval(() => set(x => x + 1), 60000); return () => clearInterval(t) }, []); return n }
export function Provider({ store, children }: { store: Store; children: ReactNode }) { return <Ctx.Provider value={store}>{children}</Ctx.Provider> }

const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
export const go = (path: string) => { location.hash = path }
export function useRoute() { const h = useSyncExternalStore(sub, () => location.hash); return useMemo(() => { const [path = '', q = ''] = h.replace(/^#\/?/, '').split('?'); return { parts: path.split('/').filter(Boolean).map(p => { try { return decodeURIComponent(p) } catch { return '' } }), query: new URLSearchParams(q), key: h } }, [h]) }
export function useOnline() { return useSyncExternalStore(f => { addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }, () => navigator.onLine) }
export const prettyDate = (d: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'short', day: 'numeric' }) => new Intl.DateTimeFormat('en-CA', { ...o, timeZone: 'UTC' }).format(new Date(`${d.slice(0, 10)}T12:00:00Z`))
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`
