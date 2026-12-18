import wings from '../../data/wings.json'
import { finds, type Find } from '../world/layout'

export { wings }
export type Wing = (typeof wings)[number]
export type Task = { title: string; daily: boolean; done?: string; note?: string }
export type Save = {
  tasks: Task[]
  total: number
  owned: string[]
  wearing: string
  lamp: '' | 'gold' | 'rose'
  cocoa: boolean
  collected: Find[]
  mailRead: number
  sound: boolean
}
export const saveKey = 'acorn-inn/grounds-v1'
export const startingGame = (): Save => ({
  tasks: [{ title: 'Water the plants', daily: false }],
  total: 0,
  owned: [],
  wearing: '',
  lamp: '',
  cocoa: false,
  collected: [],
  mailRead: -1,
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
  return s.total - Number(Boolean(s.lamp)) - Number(s.cocoa) - s.owned.length * 2
}
export const nextWing = (s: Save) => wings.find((w) => s.total < w.at)
export const level = (s: Save) => 1 + Number(s.total >= 2) + wings.filter((w) => s.total >= w.at).length
export function complete(s: Save, t: Task) {
  const i = s.tasks.indexOf(t)
  if (i < 0 || t.done === today()) return false
  s.tasks.splice(i, 1)
  if (t.daily) s.tasks.push({ ...t, done: today() })
  s.total++
  return true
}
export function dress(s: Save, w: Wing) {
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
    Number.isSafeInteger(s.mailRead) &&
    typeof s.sound === 'boolean' &&
    typeof s.cocoa === 'boolean' &&
    ['', 'gold', 'rose'].includes(s.lamp) &&
    (!s.cocoa || !!s.lamp) &&
    Array.isArray(s.tasks) &&
    s.tasks.every(
      (t) =>
        t &&
        typeof t.title === 'string' &&
        t.title.trim().length &&
        t.title.length <= 80 &&
        (t.note === undefined || (typeof t.note === 'string' && t.note.length <= 240)) &&
        typeof t.daily === 'boolean' &&
        (t.done === undefined || typeof t.done === 'string'),
    ) &&
    Array.isArray(s.owned) &&
    new Set(s.owned).size === s.owned.length &&
    s.owned.every((id) => wings.some((w) => w.id === id && s.total >= w.at)) &&
    (s.wearing === '' || s.owned.includes(s.wearing)) &&
    acorns(s) >= 0 &&
    Array.isArray(s.collected) &&
    s.collected.every((id) => finds.some((f) => f.id === id)) &&
    new Set(s.collected).size === s.collected.length
  )
}
export function readGame() {
  try {
    const raw = localStorage.getItem(saveKey)
    if (raw === null) return { state: startingGame(), invalid: false }
    const saved = JSON.parse(raw)
    if (validSave(saved)) return { state: saved, invalid: false }
  } catch (e) {
    if (!(e instanceof SyntaxError)) return { state: startingGame(), invalid: false }
  }
  return { state: startingGame(), invalid: true }
}
