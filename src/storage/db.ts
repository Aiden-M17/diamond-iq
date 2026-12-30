import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { AppEvent } from '../engine/types.ts'

export type FilmMark = { t: number; label: string }
export type Stroke = { kind: 'draw' | 'line' | 'angle'; color: string; points: [number, number][]; t: number }
export type FilmSession = { id: string; name: string; savedAt: string; recordedOn: string; size: number; duration: number; fps: number; mirrored: boolean; marks: FilmMark[]; strokes: Stroke[]; notes: string; tags: string[]; sync: number | null; file?: Blob }
interface Schema extends DBSchema {
  events: { key: string; value: AppEvent }
  pending: { key: string; value: { event_id: string } }
  kv: { key: string; value: { key: string; value: unknown; updatedAt: string } }
  revisions: { key: string; value: { key: string; revision: number } }
  film: { key: string; value: FilmSession }
}
export type DB = IDBPDatabase<Schema>
export const DB_VERSION = 1
/** Each signed-in player gets a separate database, so two people can share one device. */
export const dbName = (scope: string) => `diamond-iq:${scope}`
export function open(scope: string, onStale: () => void = () => {}): Promise<DB> {
  return openDB<Schema>(dbName(scope), DB_VERSION, {
    upgrade(db, from) { if (from < 1) { db.createObjectStore('events', { keyPath: 'event_id' }); db.createObjectStore('pending', { keyPath: 'event_id' }); db.createObjectStore('kv', { keyPath: 'key' }); db.createObjectStore('revisions', { keyPath: 'key' }); db.createObjectStore('film', { keyPath: 'id' }) } },
    blocking(_c, _b, e) { (e.target as IDBDatabase).close(); onStale() },
  })
}
