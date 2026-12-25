import wings from '../../data/wings.json'

// Each resident has a favourite place on the grounds. The two answers become
// a shared memory, so returning to a place alone never overwrites a friendship.
export const finds = {
  apple: {
    name: 'Honeycrisp apple', action: 'Shake the apple tree', clue: 'Red fruit west of the inn path',
    room: 'bakery', routine: 'Pick apples', question: 'This one’s perfectly round. What shall we bake?',
    choices: ['A tiny pie', 'Apple roses'],
    replies: ['I stamped our initials into the crust. The pie is just big enough for two.', 'I curled the peel into petals. Mallow tried to put them in a vase!'],
  },
  shell: {
    name: 'Sunrise scallop', action: 'Gather a shell', clue: 'Pink stripes west of the pier',
    room: 'baths', routine: 'Comb the beach', question: 'I can hear my little bay in there. What do you hear?',
    choices: ['Waves on stones', 'A whale singing'],
    replies: ['I lined the bath with pebbles. Now we can hear that soft clatter here too.', 'I still hum our whale song when I open the baths. It echoes beautifully.'],
  },
  mushroom: {
    name: 'Spotted parasol', action: 'Forage in the shade', clue: 'Beneath the trees beyond the lanterns',
    room: 'hollow', routine: 'Look for mushrooms', question: 'Somebody lives under this cap. What should we leave at their door?',
    choices: ['A little ladder', 'A leaf umbrella'],
    replies: ['Three tiny muddy footprints on our ladder this morning!', 'Someone returned our umbrella, neatly folded. With a thank-you dewdrop.'],
  },
  butterfly: {
    name: 'Apricot skipper', action: 'Ready the net', clue: 'Golden wings over the west lawn',
    room: 'tea', routine: 'Follow butterflies', question: 'Off it goes! Which flowers shall we plant for its return?',
    choices: ['Peach blossoms', 'Bluebells'],
    replies: ['The skipper came back! It found the first peach blossom before I did.', 'When it lands on our bluebells, I can almost hear them ring.'],
  },
  fish: {
    name: 'Ribbonfin', action: 'Cast a line', clue: 'Ripples at the tip of Shell pier',
    room: 'snow', routine: 'Fish from the pier', question: 'Look at that tail! Before we let it go, what should we call it?',
    choices: ['Socks', 'Captain Ripple'],
    replies: ['Socks came by the pier again. Still looking for a matching pair, I think.', 'Captain Ripple saluted me with a splash. Right in the whiskers.'],
  },
  bottle: {
    name: 'Sea-glass letter', action: 'Open the bottle', clue: 'A glint east of Shell pier',
    room: 'moon', routine: 'Search for letters', question: 'Our little traveller needs a way home. What shall we draw on the map?',
    choices: ['A candlelit window', 'A silver moon'],
    replies: ['I drew our candle in every window on the map. Nobody will miss the inn.', 'I traced your silver moon on the map. Even on cloudy nights it shines.'],
  },
} as const
export type Find = keyof typeof finds
export const findIds = Object.keys(finds) as Find[]
export const routineFor = (room: string) => findIds.find(id => finds[id].room === room)
export const hostFor = (id: Find) => wings.find(w => w.id === finds[id].room)!

export const islands = {
  bay: { name: 'Seashell Bay', friend: 'shell', task: 'Bring water to the tide garden', reward: 'Coral blossom' },
  isle: { name: 'Moonmilk Isle', friend: 'bottle', task: 'Trace the sleeping cat in the stars', reward: 'Whisker constellation' },
} as const
export type Island = keyof typeof islands
export const islandIds = Object.keys(islands) as Island[]
export function canSail(a: Album, id: Island) {
  return a.friends[islands[id].friend] !== undefined
}

export const furnishings = {
  quilt: ['Gingham', 'Seafoam', 'Midnight'],
  lamp: ['Honey lantern', 'Shell light', 'Starlight'],
  table: ['Tea for two', 'Daisies', 'Storybooks'],
} as const
export type Furnishing = keyof typeof furnishings
export const furniture = Object.keys(furnishings) as Furnishing[]
export const travellers = {
  clover: {
    name: 'Clover', from: 'The drifting post', needs: { quilt: 0, table: 2 },
    letter: 'Dear keeper, I deliver the sea mail. May I rest my ears under a gingham quilt with a stack of storybooks?',
    note: 'I read until the sun came up. I left my favourite page folded into a little boat.',
  },
  pebble: {
    name: 'Pebble', from: 'Seashell Bay', needs: { lamp: 1, table: 1 },
    letter: 'I followed the flowers all the way from the tide garden. Could I have daisies and a shell light?',
    note: 'I kept one daisy for the crossing. The whole cabin smells of your garden.',
  },
  dusk: {
    name: 'Dusk', from: 'Moonmilk Isle', needs: { quilt: 2, lamp: 2 },
    letter: 'I’m a little owl who sleeps by day. A midnight quilt and starlight would make it feel like home.',
    note: 'I dreamed I was curled up inside our constellation. Best daytime sleep in years.',
  },
} as const
export type Guest = keyof typeof travellers
export const guestIds = Object.keys(travellers) as Guest[]
export type Decor = Record<Furnishing, number>
export function seasonalSoup(month = new Date().getMonth()) {
  return ['Winter mushroom chowder', 'Spring mushroom broth', 'Summer mushroom gazpacho', 'Autumn mushroom stew'][Math.floor(((month + 1) % 12) / 3)]
}
export const dishes = { pie: 'Apple pie', get soup() { return seasonalSoup() }, jam: 'First-pick jam', buns: 'Paw buns' }
export type Dish = keyof typeof dishes
export const dishIds = Object.keys(dishes) as Dish[]
export const habitatSize = 5
export const strandLimit = 3
function newCollection() {
  return {
    apple: 0, mushroom: 0, shell: 0, bottle: 0, butterfly: 0, fish: 0, strands: 0,
    pie: 0, soup: 0, jam: 0, buns: 0,
  }
}
type Collection = ReturnType<typeof newCollection>
export function collect(a: Album, id: Find) {
  if (!a.found.includes(id)) a.found.push(id)
  const c = a.collection
  if (id === 'fish' || id === 'butterfly') c[id] = Math.min(habitatSize, c[id] + 1)
  else c[id]++
}
export function prepareRecipe(a: Album, recipe: string) {
  const c = a.collection
  if (recipe === 'strands') {
    if (!c.shell || !c.bottle || c.strands >= strandLimit) return false
    c.shell--
    c.bottle--
  } else if (recipe === 'pie' || recipe === 'soup') {
    const ingredient = recipe === 'pie' ? 'apple' : 'mushroom'
    if (!c[ingredient]) return false
    c[ingredient]--
  } else return false
  c[recipe]++
  return true
}
export function serve(a: Album, dish: Dish) {
  if (!a.guest || !a.collection[dish]) return false
  a.collection[dish]--
  return true
}
export type Album = {
  collection: Collection
  found: Find[]
  friends: Partial<Record<Find, 0 | 1>>
  solved: Island[]
  decor: Decor
  guest: Guest | ''
  stays: Guest[]
}
export const newAlbum = (): Album => ({
  collection: newCollection(), found: [], friends: {}, solved: [], decor: { quilt: 1, lamp: 0, table: 0 }, guest: '', stays: [],
})
export function invited(a: Album, id: Guest) {
  if (id === 'clover') return a.found.includes('bottle')
  return a.solved.includes(id === 'pebble' ? 'bay' : 'isle')
}
export function requests(id: Guest) {
  return Object.entries(travellers[id].needs) as [Furnishing, number][]
}
export function ready(a: Album, id: Guest) {
  return invited(a, id) && requests(id).every(([key, n]) => a.decor[key] === n)
}
export function checkIn(a: Album, id: Guest) {
  if (a.guest || !ready(a, id)) return false
  a.guest = id
  return true
}
export function checkOut(a: Album) {
  if (!a.guest) return
  const id = a.guest
  if (!a.stays.includes(id)) a.stays.push(id)
  a.guest = ''
  return id
}
function collection<T extends string>(values: T[], ids: T[]) {
  return Array.isArray(values) && new Set(values).size === values.length && values.every(v => ids.includes(v))
}
export function validAlbum(a: Album, total: number) {
  return !!a && typeof a === 'object' &&
    collection(a.found, findIds) &&
    !!a.collection && typeof a.collection === 'object' && !Array.isArray(a.collection) &&
    Object.keys(newCollection()).every(k => {
      const n = a.collection[k as keyof Collection]
      return Number.isSafeInteger(n) && n >= 0
    }) && a.collection.strands <= strandLimit &&
    (['fish', 'butterfly'] as const).every(id =>
      a.collection[id] <= habitatSize && (a.collection[id] > 0) === a.found.includes(id)) &&
    !!a.friends && typeof a.friends === 'object' && !Array.isArray(a.friends) &&
    Object.entries(a.friends).every(([key, choice]) =>
      a.found.includes(key as Find) && hostFor(key as Find).at <= total && (choice === 0 || choice === 1)) &&
    collection(a.solved, islandIds) && a.solved.every(id => canSail(a, id)) &&
    !!a.decor && Object.keys(a.decor).length === furniture.length &&
    furniture.every(key => Number.isInteger(a.decor[key]) && a.decor[key] >= 0 && a.decor[key] < furnishings[key].length) &&
    (a.guest === '' || (guestIds.includes(a.guest) && ready(a, a.guest))) &&
    collection(a.stays, guestIds) && a.stays.every(id => invited(a, id))
}
