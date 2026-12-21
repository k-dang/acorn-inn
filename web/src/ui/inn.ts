import { art, button, card, list, photo, portrait, row, show } from './dialog'
import { icon } from './icons'
import { meter } from './quests'
import { meadowRestored } from '../game/meadow'
import { trailHint } from './meadow'
import { acorns, fableArrived, fableSettled, hotelRooms, hotelWings, Outfit, Save, sets, souvenirs, wardrobe, Wing } from '../game/progress'

const pages = [
  [
    'star',
    'Once there was a star afraid of the dark. At the edge of the woods, she tucked in all five points and waited for morning.',
  ],
  [
    'friend',
    '“I can shine as far as that mushroom,” blinked a firefly. “I can do the next one,” said the star.',
  ],
  [
    'home',
    'They took turns lighting the path all the way home. At the door the star whispered, “Could we take the long way tomorrow?”',
  ],
]
export function story(page: number) {
  const [image, line] = pages[page]
  show(
    'book',
    'Fable’s first edition · ' + (page + 1) + ' / 3',
    'Two Little Lights',
    `<img class="bookart" alt="" src="${art[image]}"><p class="lettering">${line}</p>` +
      row(
        button(page ? 'book:' + (page - 1) : 'inn', page ? 'Previous' : 'Guestbook', 'secondary'),
        button(page === 2 ? 'close' : 'book:' + (page + 1), page === 2 ? 'The end' : 'Next page', 'primary'),
      ),
  )
}
export function foyer(s: Save) {
  const hint = fableSettled(s)
    ? 'Read Two Little Lights'
    : fableArrived(s) ? 'Fable is in the lobby' : 'Your first task brings Fable to the inn'
  show(
    'inn',
    'The Little Acorn Inn',
    'Welcome home',
    photo('lobby', 'The inn’s sunny oak front desk') +
      meter(s, hotelRooms) +
      list([
        card('stay', `<img src="${art.fable}" alt="">`, 'Fable’s first stay', hint),
        card(
          'rooms',
          icon('key'),
          'Hotel directory',
          hotelRooms.filter(room => room.at <= s.total).length + ' of ' + hotelRooms.length + ' rooms open',
        ),
      ]),
  )
}
export function rooms(s: Save) {
  show(
    'rooms',
    'Front desk · ' + s.total + ' tasks',
    'Hotel directory',
    meter(s, hotelRooms) +
      list([
        card(
          fableSettled(s) ? 'visit:attic' : 'stay',
          `<img src="${art.fable}" alt="">`,
          'Fable’s attic',
          fableSettled(s) ? 'Visit the little author' : 'Opens at 2 tasks',
        ),
        ...hotelWings.map((w) =>
          card(
            (s.total >= w.at ? 'visit:' : 'room:') + w.id,
            `<img src="${art[w.id]}" alt="">`,
            w.name,
            s.total >= w.at ? 'Visit · ' + w.host : 'Opens at ' + w.at + ' tasks',
          ),
        ),
      ]) +
      button('visit:lobby', 'Go to the lobby', 'secondary wide'),
  )
}
export function stay(s: Save) {
  if (!fableSettled(s)) {
    show(
      'stay',
      'Fable’s first stay',
      fableArrived(s) ? 'A room for Fable' : 'A guest on the way',
      photo('desk', 'The front desk') +
        (fableArrived(s)
          ? '<p class="lettering">“I promised my sister a story by morning. Your next task will light the attic so I can finish it.”</p>'
          : '<p>Finish a real-life task to welcome Fable. After two, his attic lights up and you can read his story together.</p>') +
        meter(s) + button('quests', 'Open quests'),
    )
    return
  }
  const rose = s.lamp === 'rose'
  show(
    'stay',
    'Fable’s attic',
    'Two Little Lights',
    photo(rose ? 'berrycocoa' : 'cocoa', 'A firefly by Fable’s cup') +
      button('book:0', 'Read Two Little Lights') +
      button(rose ? 'lamp:gold' : 'lamp:rose', rose ? 'Use the acorn lamp' : 'Use the strawberry lamp', 'secondary wide'),
  )
}
export function meet(w: Wing, s: Save) {
  const maple = w.id === 'bakery'
  const line = maple && meadowRestored(s) ? 'Pip left a floury paw print in my recipe book. I think I’ll keep it there.' : w.greeting
  show(
    'resident',
    w.name,
    w.host,
    `<p class="lettering">“${line}”</p>` + button('look:' + w.id, 'See the ' + w.hat.toLowerCase()) +
    (maple ? button('guide', trailHint(s), 'secondary wide') : ''),
  )
}
export function lockedRoom(s: Save, w: Wing) {
  const left = w.at - s.total
  show(
    'room',
    'Opens at ' + w.at + ' tasks',
    w.name,
    photo(w.id, w.name) +
      '<p>' + left + (left === 1 ? ' more task' : ' more tasks') + ' until ' + w.host + ' opens the doors.</p>' +
      button('quests', 'Open quests'),
  )
}
export function outfits(s: Save) {
  function collection(title: string, looks: Outfit[]) {
    const cards = looks.map((item) => {
      const wearing = s.wearing === item.id
      const status = wearing
        ? 'Wearing'
        : s.owned.includes(item.id)
          ? 'Owned'
          : item.id === 'berry' ? 'Meadow gift'
          : s.total < item.at
            ? item.at + ' tasks'
            : '2 acorns'
      return `<button class="card" data-do="look:${item.id}" aria-pressed="${wearing}">
        <img alt="" src="${portrait(item.id)}"><strong>${item.name}</strong><small>${status}</small></button>`
    })
    return `<h3>${title}</h3><div class="grid">${cards.join('')}</div>`
  }
  show(
    'outfits',
    acorns(s) + ' acorns · ' + s.owned.length + ' / ' + wardrobe.length + ' collected',
    'Outfits',
    (s.wearing ? button('wear:' + s.wearing, 'Back to your scarf', 'secondary wide') : '') +
      collection('Outfit sets', sets) +
      collection('Souvenir hats', souvenirs),
  )
}
export function look(s: Save, w: Outfit) {
  const owned = s.owned.includes(w.id)
  const cost = s.wearing === w.id ? 'Take off' : owned ? 'Wear now' : 'Buy & wear · 2 ' + icon('acorn')
  show(
    'look',
    acorns(s) + ' acorns · ' + (w.host ? w.host + '’s souvenir' : 'Outfit set'),
    w.name,
    `<img class="portrait" src="${portrait(w.id)}" alt="Keeper preview · ${w.name}">` +
      (w.id === 'berry' && !owned
        ? '<p>Help Pip restore Strawberry Meadow and bake with Maple to earn this gift.</p>' + button('guide', trailHint(s))
        : s.total >= w.at && (owned || acorns(s) >= 2)
        ? button('wear:' + w.id, cost)
        : (s.total < w.at
            ? `<p>Unlocks at ${w.at} tasks. You’ve finished ${s.total} so far.</p>`
            : '<p>This look costs 2 acorns. Earn one for each task you finish.</p>') +
          button('quests', 'Open quests')) +
      button('outfits', 'All outfits', 'secondary wide'),
  )
}
