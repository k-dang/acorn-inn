import type { Save } from './progress'

export const meadowOpens = 25
export const harvestAt = 35
export const meadowSteps = [
  { id: 'meet', at: meadowOpens, place: 'pip', name: 'Meet Pip', action: 'Lend a paw',
    line: '“Maple and I used to make paw buns here. Then a storm took the roof off our greenhouse. I saved one little strawberry plant. Will you help me save the rest?”',
    notice: 'Pip gave you the greenhouse key.' },
  { id: 'mend', at: meadowOpens, place: 'greenhouse', name: 'Mend the greenhouse', action: 'Fit the glass panes',
    line: 'The new panes are tucked under the workbench. A tiny leaf is poking through a crack in the boards.',
    notice: 'Sunshine at last! The greenhouse is mended.' },
  { id: 'mill', at: 28, place: 'windmill', name: 'Restart the windmill', action: 'Untie the sails',
    line: 'A red cord holds the sails still. The flour sack underneath has two small paw prints on it.',
    notice: 'The sails are turning! Flour for Maple.' },
  { id: 'fill', at: 31, place: 'pond', name: 'Fetch water at Lily Pond', action: 'Fill the watering can',
    line: 'A blue watering can waits by the stepping stones. A frog takes one look at you and politely hops out.',
    notice: 'Watering can full. Take it to the patch.' },
  { id: 'water', at: 31, place: 'patch', name: 'Water the strawberry patch', action: 'Water the seedlings',
    line: 'Pip has planted the runners in neat rows. The soil is dry and the leaves curl up at the edges.',
    notice: 'The first flowers are open!' },
  { id: 'pick', at: harvestAt, place: 'patch', name: 'Pick ripe strawberries', action: 'Pick the berries',
    line: 'There’s a sweet smell in the air. The biggest strawberries are hiding under the leaves.',
    notice: 'Basket packed! Take it to Maple at the bakery.' },
  { id: 'bake', at: harvestAt, place: 'bakery', name: 'Cook with Maple and share the harvest', action: 'Cook with Maple',
    line: '“Pip’s berries! Shall we stir up some jam or shape a batch of paw buns? Our friends are waiting on the picnic lawn.”',
    notice: 'The first harvest is shared!' },
] as const

type Step = typeof meadowSteps[number]
export const meadowStep = (s: Save): Step | undefined => meadowSteps[s.meadow]
export const meadowRestored = (s: Save) => s.meadow === meadowSteps.length
export const hasDone = (s: Save, id: Step['id']) =>
  s.meadow > meadowSteps.findIndex(step => step.id === id)

export function advanceMeadow(s: Save, id: string) {
  const step = meadowStep(s)
  if (!step || step.id !== id || s.total < step.at) return false
  s.meadow++
  if (meadowRestored(s)) s.owned.push('berry')
  return true
}
