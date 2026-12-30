import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Store } from './storage/store.ts'
import { Provider } from './ui/context.tsx'
import { Shell } from './ui/shell.tsx'
import { savedScope, startSync } from './ui/sync.ts'
import { catchInvite } from './ui/invite.ts'
import './ui/styles.css'

catchInvite(); addEventListener('hashchange', catchInvite); if (!location.hash) history.replaceState(null, '', `${location.pathname}${location.search}#/`)
const store = new Store(); void store.init(savedScope()).then(() => { startSync(store) })
createRoot(document.getElementById('root')!).render(<StrictMode><Provider store={store}><Shell /></Provider></StrictMode>)
