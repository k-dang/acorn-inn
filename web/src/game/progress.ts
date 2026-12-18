import wings from '../../data/wings.json'
import sets from '../../data/outfits.json'

export { wings }
export type Wing = (typeof wings)[number]
export type Outfit = { id: string; name: string; at: number; host?: string }
export const souvenirs = wings.map(({ id, hat, at, host }) => ({ id, name: hat, at, host }))
export { sets }
export const wardrobe: Outfit[] = [...sets, ...souvenirs]
export type Task = { title: string; daily: boolean; done?: string }
export type Save = {
  tasks: Task[]
  total: number
  owned: string[]
  wearing: string
  lamp: 'gold' | 'rose'
  sound: boolean
}
export const saveKey = 'acorn-inn/grounds-v1'
export const startingGame = (): Save => ({
  tasks: [{ title: 'Water the plants', daily: false }],
  total: 0,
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
  return s.total - s.owned.length * 2
}
const arrival = { at: 1, name: 'Fable arrives' }
const attic = { at: 2, name: 'Fable’s attic and story' }
const milestones = [arrival, attic, ...wings]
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
    if (acorns(s) < 2) return false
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
    s.total >= 0 &&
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
    new Set(s.owned).size === s.owned.length &&
    s.owned.every((id) => wardrobe.some((w) => w.id === id && s.total >= w.at)) &&
    (s.wearing === '' || s.owned.includes(s.wearing)) &&
    acorns(s) >= 0
  )
}
export function parseSave(data: unknown): Save | undefined {
  if (!validSave(data)) return
  const { tasks, total, owned, wearing, lamp, sound } = data
  return { tasks, total, owned, wearing, lamp, sound }
}
export function readGame() {
  try {
    const raw = localStorage.getItem(saveKey)
    if (raw === null) return { state: startingGame(), invalid: false }
    const saved = parseSave(JSON.parse(raw))
    if (saved) return { state: saved, invalid: false }
  } catch (e) {
    if (!(e instanceof SyntaxError)) return { state: startingGame(), invalid: false }
  }
  return { state: startingGame(), invalid: true }
}
