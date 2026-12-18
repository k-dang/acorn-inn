import { art, button, card, list, photo, portrait, row, show } from './dialog'
import { icon } from './icons'
import { gifts } from '../game/gifts'
import { meter } from './quests'
import { acorns, Save, Wing, wings } from '../game/progress'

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
    'Pip’s first edition · ' + (page + 1) + ' / 3',
    'Two Little Lights',
    `<img class="bookart" alt="" src="${art[image]}"><p class="lettering">${line}</p>` +
      row(
        button(page ? 'book:' + (page - 1) : 'inn', page ? 'Previous' : 'Guestbook', 'secondary'),
        button(page === 2 ? 'close' : 'book:' + (page + 1), page === 2 ? 'The end' : 'Next page', 'primary'),
      ),
  )
}
export function foyer(s: Save) {
  const hint = s.cocoa ? 'Read Two Little Lights' : s.lamp ? 'Bring Pip some cocoa' : 'Choose a reading lamp'
  show(
    'inn',
    'The Little Acorn Inn',
    'Welcome home',
    photo('lobby', 'The inn’s sunny oak front desk') +
      list([
        card('stay', `<img src="${art.pip}" alt="">`, 'Pip’s first stay', hint),
        card(
          'rooms',
          icon('key'),
          'Hotel directory',
          wings.filter((w) => w.at <= s.total).length + ' of 6 rooms open',
        ),
        card('mail', icon('mail'), 'Guest letters', 'Read the post'),
      ]),
  )
}
export function rooms(s: Save) {
  show(
    'rooms',
    'Front desk · ' + s.total + ' tasks',
    'Hotel directory',
    meter(s) +
      list([
        card(
          'visit:attic',
          `<img src="${art.pip}" alt="">`,
          'Pip’s attic',
          s.cocoa ? 'Visit the little author' : 'Help Pip with his story',
        ),
        ...wings.map((w) =>
          card(
            (s.total >= w.at ? 'visit:' : 'room:') + w.id,
            `<img src="${art[w.id]}" alt="">`,
            w.name,
            s.total >= w.at ? 'Visit · ' + w.host + '’s letter' : 'Opens at ' + w.at + ' tasks',
          ),
        ),
      ]) +
      button('visit:lobby', 'Go to the lobby', 'secondary wide'),
  )
}
export function stay(s: Save) {
  if (s.cocoa) {
    story(0)
    return
  }
  const needsLamp = !s.lamp
  const offer = needsLamp
    ? '<p>Choose a lamp for one acorn.</p><div class="grid">' +
      ['gold', 'rose']
        .map((lamp, i) =>
          button(
            'lamp:' + lamp,
            photo(lamp === 'gold' ? 'room' : 'rose', '') + (i ? 'Strawberry' : 'Acorn'),
            'card',
          ),
        )
        .join('') +
      '</div>'
    : button('cocoa', 'Bring cocoa · 1 ' + icon('acorn'))
  show(
    'stay',
    'Guest 01 · ' + acorns(s) + ' acorns',
    needsLamp ? 'A room for Pip' : 'A little inspiration',
    photo(needsLamp ? 'desk' : s.lamp === 'gold' ? 'room' : 'rose', 'Pip, a ginger cat in a yellow coat') +
      `<p class="lettering">${needsLamp ? '“I promised my sister a story by morning. May I borrow a light? I can barely see my pencil.”' : '“My star is afraid of the dark. How will she get home? I think a warm drink might help.”'}</p>` +
      (acorns(s) ? offer : button('quests', 'Earn an acorn for ' + (needsLamp ? 'a lamp' : 'cocoa'))) +
      button('visit:lobby', 'Go to the lobby', 'secondary wide'),
  )
}
export function finishStay(s: Save) {
  show(
    'story',
    'Pip’s letter',
    'For my innkeeper',
    photo(s.lamp === 'rose' ? 'berrycocoa' : 'cocoa', 'A firefly by Pip’s cup') +
      '<p class="lettering">A firefly landed on my cup. That’s how I found the ending! I’m leaving the very first copy with you.</p><p class="seal">Love, Pip</p>' +
      button('book:0', 'Read Two Little Lights'),
  )
}
export function room(s: Save, w: Wing, visiting = false) {
  const ready = s.total >= w.at
  const addition = gifts.find((g) => g.id === w.id)?.note ?? 'Maple has opened the bakery across the bridge.'
  show(
    'room',
    ready ? 'From ' + w.host : 'Restoring the inn',
    w.name,
    photo(w.id, w.name) +
      (ready
        ? `<p class="lettering">“${w.line}”</p><p class="seal">${icon('paw')}${w.host}</p><p class="small">${addition}</p>` +
          button('look:' + w.id, 'Try the ' + w.hat.toLowerCase()) +
          (visiting ? '' : button('visit:' + w.id, 'Visit ' + w.name, 'secondary wide'))
        : `<p>${w.at - s.total} more ${w.at - s.total === 1 ? 'task' : 'tasks'} until ${w.host} opens the doors. Your acorns are yours to spend.</p>` +
          button('quests', 'Open quests')) +
      button('rooms', 'Hotel directory', 'secondary wide'),
  )
}
export function outfits(s: Save) {
  show(
    'outfits',
    acorns(s) + ' acorns · ' + s.owned.length + ' / 6 collected',
    'Outfits',
    '<div class="grid">' +
      wings
        .map((w) => {
          const status =
            s.wearing === w.id
              ? 'Wearing'
              : s.owned.includes(w.id)
                ? 'In your bag'
                : s.total < w.at
                  ? w.at + ' tasks'
                  : '2 acorns'
          return `<button class="card" data-do="look:${w.id}" aria-pressed="${s.wearing === w.id}">
        <img alt="" src="${portrait(w.id)}"><strong>${w.hat}</strong><small>${status}</small></button>`
        })
        .join('') +
      '</div>' +
      (s.wearing ? button('wear:' + s.wearing, 'Take off hat', 'secondary wide') : ''),
  )
}
export function look(s: Save, w: Wing) {
  const owned = s.owned.includes(w.id)
  const cost = s.wearing === w.id ? 'Take off' : owned ? 'Wear now' : 'Buy & wear · 2 ' + icon('acorn')
  show(
    'look',
    acorns(s) + ' acorns · ' + w.host + '’s souvenir',
    w.hat,
    `<img class="portrait" src="${portrait(w.id)}" alt="The keeper wearing the ${w.hat.toLowerCase()}">` +
      (s.total >= w.at
        ? button('wear:' + w.id, cost)
        : `<p>${w.name} opens at ${w.at} tasks. You’ve finished ${s.total} so far.</p>` +
          button('quests', 'Open quests')) +
      button('outfits', 'All outfits', 'secondary wide'),
  )
}
export function mail(s: Save) {
  const unlocked = wings.filter((w) => w.at <= s.total).reverse()
  const letters = unlocked.map((w) => card('room:' + w.id, `<img src="${art[w.id]}" alt="">`, w.host, w.name))
  if (s.cocoa) letters.push(card('book:0', icon('mail'), 'Pip', 'Your first edition'))
  show(
    'mail',
    'Acorn post',
    'Your letters',
    (unlocked.length || s.cocoa
      ? list(letters)
      : '<p class="lettering">Dear keeper,</p><p class="lettering">Pip needs a quiet corner to finish his story. Will you meet him at the inn? I’m saving you a bun for when the bakery opens at five tasks.</p><p class="seal">Maple</p>') +
      button(s.cocoa ? 'walk:bakery' : 'walk:inn', s.cocoa ? 'Walk to the bakery' : 'Walk to the inn') +
      row(button('post', 'Make a postcard', 'secondary'), button('receive', 'Open a postcard', 'secondary')),
  )
}
