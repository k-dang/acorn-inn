import { collect, findIds, newAlbum, validAlbum, type Album } from './album'
import wings from '../../data/wings.json'
import sets from '../../data/outfits.json'
import { meadowOpens, meadowSteps, meadowRestored } from './meadow'

export { wings }
export type Wing = (typeof wings)[number]
export type Outfit = { id: string; name: string; at: number; host?: string }
export const souvenirs = wings.map(({ id, hat, at, host }) => ({ id, name: hat, at, host }))
export { sets }
export const wardrobe: Outfit[] = [...sets, ...souvenirs]
export type Task = { title: string; daily: boolean; done?: string }
export const picnicMemories = {
  'pip-jam': ['Pip', 'First-pick jam', 'I can taste the sunshine from our patch!'],
  'pip-buns': ['Pip', 'Paw buns', 'Look, the toes fit my paw!'],
  'fable-jam': ['Fable', 'First-pick jam', 'A jam stain on page seven. Now I’ll always find my place!'],
  'fable-buns': ['Fable', 'Paw buns', 'A crumb for my bookmark!'],
} as const
export type PicnicMemory = keyof typeof picnicMemories
export type Save = {
  album: Album
  tasks: Task[]
  total: number
  meadow: number
  picnics: PicnicMemory[]
  owned: string[]
  wearing: string
  lamp: 'gold' | 'rose'
  sound: boolean
}
export const saveKey = 'acorn-inn/grounds-v1'
export const startingGame = (): Save => ({
  album: newAlbum(),
  tasks: [{ title: 'Water the plants', daily: false }],
  total: 0,
  meadow: 0,
  picnics: [],
  owned: [],
  wearing: '',
  lamp: 'gold',
  sound: false,
})
export function today() {
  const now = new Date()
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-')
}
export function pending(tasks: Task[]) {
  const date = today()
  return tasks.filter((t) => t.done !== date)
}
export function acorns(s: Save) {
  const purchases = s.owned.filter(id => id !== 'berry')
  return s.total - purchases.length * 2
}
const arrival = { at: 1, name: 'Fable arrives' }
const attic = { at: 2, name: 'Fable’s attic and story' }
const milestones = [arrival, attic, ...wings, { at: meadowOpens, name: 'Strawberry Meadow' }]
export const hotelWings = wings.filter(w => w.id !== 'bakery')
export const hotelRooms = [attic, ...hotelWings]
export const fableArrived = (s: Save) => s.total >= arrival.at
export const fableSettled = (s: Save) => s.total >= attic.at
export const nextMilestone = (s: Save, track = milestones) => track.find((m) => s.total < m.at)
export const level = (s: Save) => 1 + Number(fableSettled(s)) + wings.filter((w) => s.total >= w.at).length
export function complete(s: Save, t: Task) {
  const i = s.tasks.indexOf(t)
  if (i < 0 || t.done === today()) return false
  s.tasks.splice(i, 1)
  if (t.daily) s.tasks.push({ ...t, done: today() })
  s.total++
  return true
}
export function dress(s: Save, w: Outfit) {
  if (s.total < w.at) return false
  if (!s.owned.includes(w.id)) {
    if (w.id === 'berry' || acorns(s) < 2) return false
    s.owned.push(w.id)
  }
  s.wearing = s.wearing === w.id ? '' : w.id
  return true
}
export function validSave(data: unknown): data is Save {
  if (!data || typeof data !== 'object') return false
  const s = data as Save
  return (
    Number.isSafeInteger(s.total) &&
    s.total >= 0 && validAlbum(s.album, s.total) &&
    Number.isInteger(s.meadow) &&
    s.meadow >= 0 && s.meadow <= meadowSteps.length &&
    (!s.meadow || s.total >= meadowSteps[s.meadow - 1].at) &&
    Array.isArray(s.picnics) &&
    (!s.picnics.length || meadowRestored(s)) &&
    s.picnics.every(key => typeof key === 'string' && Object.hasOwn(picnicMemories, key)) &&
    new Set(s.picnics).size === s.picnics.length &&
    typeof s.sound === 'boolean' &&
    (s.lamp === 'gold' || s.lamp === 'rose') &&
    Array.isArray(s.tasks) &&
    s.tasks.every(
      (t) =>
        t &&
        typeof t.title === 'string' &&
        t.title.trim().length &&
        t.title.length <= 80 &&
        typeof t.daily === 'boolean' &&
        (t.done === undefined || typeof t.done === 'string'),
    ) &&
    Array.isArray(s.owned) &&
    s.owned.includes('berry') === meadowRestored(s) &&
    new Set(s.owned).size === s.owned.length &&
    s.owned.every((id) => wardrobe.some((w) => w.id === id && s.total >= w.at)) &&
    (s.wearing === '' || s.owned.includes(s.wearing)) &&
    acorns(s) >= 0
  )
}
export function parseSave(data: unknown): Save | undefined {
  if (data && typeof data === 'object') data = { album: newAlbum(), meadow: 0, picnics: [], ...data }
  // Older scrapbooks recorded each discovery once, without quantities.
  if (data && typeof data === 'object' && 'album' in data) {
    const a = data.album as Partial<Album>
    if (a && typeof a === 'object' && !('collection' in a) && Array.isArray(a.found)) {
      const migrated = newAlbum()
      for (const id of findIds) if (a.found.includes(id)) collect(migrated, id)
      data = { ...data, album: { ...a, collection: migrated.collection } }
    }
  }
  if (!validSave(data)) return
  const { album, tasks, total, meadow, picnics, owned, wearing, lamp, sound } = data
  return { album, tasks, total, meadow, picnics, owned, wearing, lamp, sound }
}
export function readGame() {
  try {
    const raw = localStorage.getItem(saveKey)
    if (raw === null) return { state: startingGame(), invalid: false, firstVisit: true }
    const saved = parseSave(JSON.parse(raw))
    if (saved) return { state: saved, invalid: false }
  } catch (e) {
    if (!(e instanceof SyntaxError)) return { state: startingGame(), invalid: false, firstVisit: true }
  }
  return { state: startingGame(), invalid: true }
}
