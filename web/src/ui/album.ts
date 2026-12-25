import { dishes, dishIds, habitatSize, strandLimit, type Album, type Dish, canSail, findIds, finds, guestIds, hostFor, invited, islandIds, islands, requests, travellers, furnishings, ready,
  type Find, type Guest } from '../game/album'
import type { Save } from '../game/progress'
import { art, button, card, list, row, show } from './dialog'
import { icon } from './icons'

export function albumCard(s: Save) {
  return card('album', icon('album'), 'Scrapbook', s.album.found.length + ' / 6 finds · Friends, trips & stays')
}
export function album(s: Save) {
  const a = s.album
  const stamps = findIds.map(id => {
    const found = a.found.includes(id)
    return button('field:' + id, icon(id) + '<strong>' + (found ? finds[id].name : finds[id].clue) + '</strong>',
      'stamp' + (found ? ' collected' : ''))
  }).join('')
  show('album', 'Field notes · ' + a.found.length + ' / 6', 'My scrapbook',
    '<div class="stamps">' + stamps + '</div>' +
    list([
      galleryCard(a),
      card('friends', icon('paw'), 'Friends', Object.keys(a.friends).length + ' / 6 shared walks'),
      card('guests', icon('key'), 'Guestbook', a.stays.length + ' / 3 letters'),
      card('ferry', icon('map'), 'Island trips', a.solved.length + ' / 2 keepsakes'),
      s.picnics.length ? card('memories', icon('berry'), 'Picnic memories', s.picnics.length + ' / 4 treats shared') : '',
    ]))
}
export function fieldNote(s: Save, id: Find) {
  const info = finds[id], host = hostFor(id)
  const found = s.album.found.includes(id)
  show('field', found ? 'In the scrapbook' : 'A clue on the grounds', info.name,
    '<div class="specimen">' + icon(id) + '</div><p>' + info.clue + '.</p>' +
    '<p>' + findUse(s.album, id) + '</p>' +
    button('find:' + id, info.action) +
    (s.total >= host.at ? button('join:' + id, info.routine + ' with ' + host.host, 'secondary wide')
      : '<p class="small">' + host.host + ' can join you at ' + host.at + ' tasks.</p>') +
    (found ? button('directions:gallery', 'Find the Nature Gallery', 'secondary wide') : '') +
    (found && id === 'bottle' ? button('mail:clover', 'Read Clover’s letter', 'secondary wide') : '') +
    button('album', 'Scrapbook', 'secondary wide'))
}

export function friends(s: Save) {
  show('friends', 'Scrapbook · Shared walks', 'Friends', list(findIds.map(id => {
    const w = hostFor(id)
    const choice = s.album.friends[id]
    const status = s.total < w.at ? 'Arrives at ' + w.at + ' tasks' :
      choice === undefined ? finds[id].routine : 'Close friends · ' + finds[id].choices[choice]
    return card(s.total >= w.at ? 'friend:' + id : 'room:' + w.id, '<img alt="" src="' + art[w.id] + '">', w.host, status)
  })) + button('album', 'Scrapbook', 'secondary wide'))
}
export function afterWalk(s: Save, id: Find) {
  const info = finds[id], host = hostFor(id)
  const choice = s.album.friends[id]
  const trip = islandIds.find(key => islands[key].friend === id)
  show('after-walk', host.host + ' · ' + (choice === undefined ? 'A walk together' : 'Close friends'), info.name,
    '<div class="specimen">' + icon(id) + '</div>' +
    '<p class="lettering">“' + (choice === undefined ? info.question : info.replies[choice]) + '”</p>' +
    (choice === undefined ? row(...info.choices.map((line, i) => button('answer:' + id + ':' + i, line, 'primary')))
      : (trip ? button('ferry', 'Visit ' + islands[trip].name) : '') +
        (id === 'bottle' ? button('mail:clover', 'Read Clover’s letter', 'secondary wide') : '') +
        button('close', 'Back to the grounds', 'secondary wide')))
}

export function ferry(s: Save, onPier: boolean) {
  show('ferry', 'Shell pier · Island trips', 'Where to sail?', list(islandIds.map(id => {
    const { name, friend, task, reward } = islands[id]
    const unlocked = canSail(s.album, id)
    const w = hostFor(friend)
    const hint = s.total < w.at ? 'Meet ' + w.host + ' at ' + w.at + ' tasks'
      : finds[friend].routine + ' with ' + w.host + ' to get a chart'
    return card(unlocked ? (onPier ? 'sail:' : 'walk:') + id : s.total < w.at ? 'room:' + w.id : 'join:' + friend,
      icon(id === 'bay' ? 'shell' : 'star'), name, unlocked ?
        (onPier ? 'Sail · ' : 'Walk & sail · ') + (s.album.solved.includes(id) ? reward + ' collected' : task) : hint)
  })) + button('album', 'Scrapbook', 'secondary wide'))
}

const invitations = { clover: 'Find the sea-glass letter', pebble: 'Water the tide garden', dusk: 'Trace the stars' }
const symbols = { clover: 'bottle', pebble: 'shell', dusk: 'star' }
export function guestbook(s: Save) {
  const a = s.album
  show('guests', 'The Little Acorn Inn · ' + a.stays.length + ' / 3', 'Guestbook',
    list(guestIds.map(id => {
      const open = invited(a, id)
      const status = a.guest === id ? 'Staying now' : a.stays.includes(id) ? 'A thank-you letter' : 'New request'
      return card(open ? 'mail:' + id : id === 'clover' ? 'field:bottle' : 'ferry', icon(symbols[id]),
        travellers[id].name, open ? status : invitations[id])
    })) + button('directions:guest', 'Find the guest room') + button('album', 'Scrapbook', 'secondary wide'))
}
export function mail(s: Save, id: Guest, atBell: boolean) {
  const a = s.album, guest = travellers[id]
  const staying = a.guest === id
  const returning = a.stays.includes(id)
  const wishes = requests(id).map(([k, i]) => {
    const matched = a.decor[k] === i
    return '<li>' + icon(matched ? 'check' : 'labels') + furnishings[k][i] + (matched ? ' · ready' : ' · change ' + k) + '</li>'
  }).join('')
  const action = a.guest ? button('directions:guest', 'Find ' + travellers[a.guest].name) :
    atBell && ready(a, id) ? button('welcome:' + id, (returning ? 'Welcome back, ' : 'Welcome ') + guest.name + '!') :
    button('prepare:' + id, 'Prepare the room')
  show('mail', guest.from, (returning ? 'A note from ' : 'A letter from ') + guest.name,
    '<p class="lettering">“' + (returning ? guest.note : guest.letter) + '”</p>' +
    (staying ? '' : '<ul class="wishes">' + wishes + '</ul>') + action +
    button('guests', 'Guestbook', 'secondary wide'))
}

export function galleryCard(a: Album) {
  const done = a.found.length === findIds.length
  return card('directions:gallery', icon(done ? 'acorn' : 'butterfly'), 'Nature Gallery',
    done ? 'Golden acorn earned · Lobby stairs' : a.found.length + ' / 6 exhibits · Collect all six for a golden acorn')
}

export function findUse(a: Album, id: Find) {
  const c = a.collection
  return {
    apple: c.apple + (c.apple === 1 ? ' apple' : ' apples') + ' · Bake a pie in the gallery kitchen',
    mushroom: c.mushroom + (c.mushroom === 1 ? ' mushroom' : ' mushrooms') + ' · Cook seasonal soup in the gallery',
    shell: c.shell + (c.shell === 1 ? ' shell' : ' shells') + ' · Pair with sea glass at the aquarium',
    bottle: 'Sea glass × ' + c.bottle + ' · Pair with shells at the aquarium',
    butterfly: c.butterfly + ' / ' + habitatSize + ' butterflies in the gallery garden',
    fish: c.fish + ' / ' + habitatSize + ' fish in the gallery aquarium',
  }[id]
}

export function exhibit(a: Album, place: string) {
  const c = a.collection
  const heading = 'Nature Gallery · ' + a.found.length + ' / 6 exhibits'
  const trail = (id: Find) => card('field:' + id, icon(id), finds[id].name, findUse(a, id))
  if (place === 'garden') {
    show('exhibit', heading, 'Butterfly garden',
      '<p>Each skipper you meet brings another to the flowers, up to five.</p>' + list([trail('butterfly')]))
  } else if (place === 'aquarium') {
    show('exhibit', heading, 'The tide tank',
      '<p>String a shell and a piece of sea glass into a hanging ornament. Your original finds stay on display.</p>' +
      (c.strands === strandLimit ? '<p>All three ornaments are hanging!</p>' :
        c.shell && c.bottle ? button('make:strands', 'Craft ornament · 1 shell + 1 sea glass') :
        '<p>Gather 1 shell and 1 sea glass for the next ornament.</p>') +
      list([trail('shell'), trail('bottle'), trail('fish')]))
  } else if (place === 'kitchen') {
    show('exhibit', heading, 'Gallery kitchen',
      '<p>Cook here or bring an extra treat from a Strawberry Meadow picnic. Give it to a traveller at the guest room bell.</p>' +
      list([
        c.apple ? card('make:pie', icon('apple'), 'Bake apple pie', 'Use 1 apple · ' + c.apple + ' in stock') : trail('apple'),
        c.mushroom ? card('make:soup', icon('mushroom'), 'Cook ' + dishes.soup, 'Use 1 mushroom · ' + c.mushroom + ' in stock') : trail('mushroom'),
        card('guests', icon('bag'), 'Guest treats', dishIds.map(k => dishes[k] + ' × ' + c[k]).join(' · ')),
      ]))
  }
}

export function greet(a: Album, gift?: Dish) {
  const id = a.guest
  if (!id) return
  const returning = a.stays.includes(id)
  const line = {
    clover: 'All my letters are delivered. May I read one more story before I go?',
    pebble: 'Little pools of light, just like home. I think I can hear the garden fountain.',
    dusk: 'You tucked the night sky into my bed. How did you know where all the stars go?',
  }[id]
  const thanks = {
    pie: 'That little lattice crust! I saved the last buttery corner for you.',
    soup: 'You can taste the whole woodland in one spoonful. I’m warm right down to my toes.',
    jam: 'A spoonful of Strawberry Meadow! May I take the empty jar home for my treasures?',
    buns: 'You even made the little paw pads! I almost can’t bear to eat them.',
  }
  const treats = dishIds.filter(d => a.collection[d])
  show('greet', gift ? 'Shared · ' + dishes[gift] : returning ? 'A familiar face' : 'A first visit', travellers[id].name,
    '<p class="lettering">“' + (gift ? thanks[gift] : line) + '”</p>' +
    (treats.length ? list(treats.map(d => button('give:' + d, 'Give ' + dishes[d] + ' · ' + a.collection[d], 'secondary wide'))) :
      button('directions:gallery', 'Find the gallery kitchen', 'secondary wide')) +
    button('close', 'Stay a little longer') +
    button('checkout', 'See ' + travellers[id].name + ' off', 'secondary wide'))
}
