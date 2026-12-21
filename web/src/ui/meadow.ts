import { harvestAt, hasDone, meadowOpens, meadowRestored, meadowStep, meadowSteps } from '../game/meadow'
import type { Save } from '../game/progress'
import { meadowPlaces, type MeadowPlace } from '../world/meadow-layout'
import { art, button, card, portrait, row, sheet, show } from './dialog'
import { icon } from './icons'

export function trailHint(s: Save) {
  const step = meadowStep(s)
  if (!step) return 'Maple’s recipe book'
  if (s.total < step.at) return step.name + ' · ' + s.total + ' / ' + step.at + ' tasks'
  return step.name
}

export function trailCard(s: Save) {
  if (s.total < 20) return ''
  const step = meadowStep(s)
  if (!step) return card('recipe:0', icon('berry'), 'Maple’s recipe book', 'Three meadow recipes')
  const detail = s.total < meadowOpens ? 'The trail east of Strawberry Bakery' :
    step.place === 'bakery' ? 'Bring the basket to Maple' : 'Next stop · ' + meadowPlaces[step.place].name
  return card('guide', icon('berry'), 'Strawberry Meadow', detail)
}

const pipPortrait = () => '<img class="portrait" src="' + art.pip + '" alt="Pip in a straw hat, holding a basket of berries">'
export function lockedTrail(s: Save) {
  const left = meadowOpens - s.total
  show('trail', 'The path east of the bakery', 'Strawberry Meadow',
    pipPortrait() +
    '<p class="lettering">“I’m Pip. When the trail opens, come help me put the roof back on Maple’s old greenhouse.”</p>' +
    '<p>' + left + (left === 1 ? ' more task' : ' more tasks') + ' to open the trail at ' + meadowOpens + '.</p>' +
    button('quests', 'Open quests'))
}

function description(s: Save, place: MeadowPlace) {
  switch (place) {
    case 'pip': return meadowRestored(s)
      ? '“Maple sent the smallest bun back for me. I knew it was yours by the paw print.”'
      : '“Maple always saved the first strawberry of the summer for me. This year I’m saving it for her.”'
    case 'greenhouse': return hasDone(s, 'mend')
      ? 'The new panes are warm to the touch. Strawberry runners are spilling out of the window boxes.'
      : 'A storm lifted half the roof away. Pip has the key to the workbench.'
    case 'windmill': return hasDone(s, 'mill')
      ? 'The sails hum overhead. Two sacks of flour wait by the door, just as soft and white as snow.'
      : 'The red cord is still tied tight. The mill has been quiet since the storm.'
    case 'pond': return hasDone(s, 'fill')
      ? 'A frog has claimed the biggest lily pad. Every so often, it lets out a very small croak.'
      : 'There’s a watering can on the far bank. The stepping stones are just wide enough for four paws.'
    case 'patch': return hasDone(s, 'water')
      ? s.total >= harvestAt ? 'The air smells of sun-warmed berries.' : 'Every white flower will become a strawberry.'
      : 'The leaves here are thirsty. A few drops from Lily Pond will help them bloom.'
    case 'home': return ''
  }
}

export function meadowVisit(s: Save, place: MeadowPlace | 'bakery') {
  const step = meadowStep(s)
  const active = step?.place === place
  const name = place === 'bakery' ? 'Maple' : meadowPlaces[place].name
  const title = active ? step.name : name
  const pic = place === 'pip' ? pipPortrait() : place === 'bakery' ? dish('bun') : ''
  const line = active && step.at <= s.total ? step.line : place === 'bakery' ? '' : description(s, place)
  const action = active && step.at <= s.total ? button('step:' + step.id, step.action) :
    step && step.at > s.total
      ? '<div class="accent">' + trailHint(s) + '</div>' + button('quests', 'Open quests')
      : button('guide', trailHint(s))
  const tag = active ? name + ' · ' + (s.meadow + 1) + ' of ' + meadowSteps.length : 'Strawberry Meadow'
  show('meadow', tag, title, pic + '<p class="lettering">' + line + '</p>' + action +
    (place === 'patch' && hasDone(s, 'pick') ? button('pick', 'Pick more berries', 'secondary wide') : ''))
}

export function pickBerries(done: () => void) {
  const berries = [true, false, true, false, true, false]
  const targets = berries.map((ripe, i) =>
    '<button class="' + (ripe ? 'ripe' : 'unripe') + '" aria-label="' +
      (ripe ? 'Ripe strawberry ' : 'Unripe strawberry ') + (i + 1) + '">' + icon('berry') + '</button>')
  show('pick', 'Strawberry Meadow · Harvest', 'Fill the basket',
    '<p>Pick three plump red berries. Leave the little green ones to grow.</p>' +
    '<div class="berry-patch">' + targets.join('') + '</div>' +
    '<p class="basket" role="status">0 of 3 berries picked</p>')
  const status = sheet.querySelector<HTMLElement>('.basket')!
  let count = 0
  sheet.querySelectorAll<HTMLButtonElement>('.berry-patch button').forEach((berry, i) => {
    berry.onclick = () => {
      if (!berries[i]) {
        status.textContent = 'Still growing! Try a bigger one.'
        return
      }
      berry.disabled = true
      berry.innerHTML = icon('check')
      berry.setAttribute('aria-label', 'Picked strawberry ' + (i + 1))
      status.textContent = ++count + ' of 3 berries picked'
      if (count === 3) done()
    }
  })
}

const recipes = [
  { id: 'bun', name: 'Strawberry paw buns', ingredients: 'Soft bread dough · Strawberry jam · Butter',
    recipe: 'Roll one big ball of dough and three tiny toes for each paw. Press a hollow in the middle and spoon in a little jam. Bake until golden and brush with butter.',
    note: '“Always make an extra for the walk home.” — Maple' },
  { id: 'jam', name: 'First-pick jam', ingredients: 'Strawberries · Sugar · Lemon',
    recipe: 'Hull the berries and crush them with a fork. Stir in sugar and a squeeze of lemon. Simmer until a drop holds its shape on a cold saucer. Cool before spreading.',
    note: '“The tiny berries make the brightest jam.” — Pip' },
  { id: 'milk', name: 'Meadow milk', ingredients: 'Ripe strawberries · Milk · Honey',
    recipe: 'Mash a handful of strawberries with a little honey. Spoon them into a tall glass and pour in cold milk. Give it one slow swirl to make pink clouds.',
    note: '“I like to drink it on the stepping stones.” — Pip' },
]

function dish(id: string) {
  const bun = `<ellipse cx="100" cy="80" rx="76" ry="24" fill="#fff3d5"/>
    <ellipse cx="100" cy="79" rx="67" ry="18" fill="none" stroke="#6ca794"/>
    <g fill="#e69241" stroke="#935024">
      <ellipse cx="63" cy="40" rx="17" ry="20" transform="rotate(-24 63 40)"/>
      <ellipse cx="100" cy="30" rx="18" ry="22"/><ellipse cx="137" cy="40" rx="17" ry="20" transform="rotate(24 137 40)"/>
      <path d="M50 75Q48 57 75 49Q97 33 125 49Q160 59 147 80Q135 97 100 88Q55 97 50 75Z"/>
    </g><g fill="none" stroke="#ffe391" stroke-width="5"><path d="M53 37Q52 29 59 27M90 26Q91 18 98 17M128 34Q130 26 137 26M60 69Q64 61 72 60"/></g>
    <path d="M76 72Q76 62 95 56Q102 53 112 59Q135 73 113 78Q101 75 91 78Q76 80 76 72Z" fill="#e64246" stroke="#a63230"/>
    <path d="M86 68L94 63" fill="none" stroke="#ffb8a3" stroke-width="4"/>`
  const jam = `<path fill="#e64c53" d="M66 26H134Q145 41 142 87Q140 101 100 101T58 87Q55 40 66 26Z"/>
    <rect x="54" y="48" width="92" height="34" rx="11" fill="#fff6d4"/>
    <path fill="#f69989" d="M60 16L45 38Q50 46 65 38Q76 48 88 38Q100 48 113 38Q127 47 136 38Q150 44 155 37L140 16Z"/>
    <rect x="58" y="9" width="84" height="15" rx="6" fill="#ffc24b"/>
    <path d="M100 58C78 42 82 70 100 77C118 68 121 44 100 58Z" fill="#ef594d"/>`
  const milk = `<path d="M66 21H134L127 98Q103 105 73 98Z" fill="#ffeded"/>
    <path d="M69 47Q83 38 98 52T131 49L126 96Q104 102 74 96Z" fill="#ff9ca2" stroke="none"/>
    <path d="M82 46L84 81" stroke="#fffbdf" stroke-width="6"/>
    <path d="M114 62L125 8H147" fill="none" stroke="#39866c" stroke-width="8"/>
    <path d="M70 17C45 4 43 31 65 44C87 35 96 9 70 17Z" fill="#ea534d"/>
    <path d="M64 19L54 9L65 12L70 4L74 13L83 11L76 20Z" fill="#7bad46"/>`
  return `<svg class="dish" viewBox="0 0 200 110" aria-hidden="true" stroke="#8b512a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="100" cy="92" rx="78" ry="15" fill="#eec179" opacity=".55" stroke="none"/>
    ${id === 'bun' ? bun : id === 'jam' ? jam : milk}
    <path fill="#ffca50" stroke="none" d="M28 29L31 41L40 44L31 47L28 58L25 47L16 44L25 41ZM171 47L174 54L181 57L174 60L171 68L168 60L161 57L168 54Z"/>
  </svg>`
}

export function firstBatch() {
  show('batch', 'Meadow story complete', 'Paw buns for everyone',
    dish('bun') + '<p class="lettering">“See the little one? That’s Pip’s. Let’s leave the rest on the picnic blanket for our friends.”</p>' +
    '<div class="reward"><img alt="" src="' + portrait('berry') + '">' +
    '<span>Berry picker outfit<small>A gift from Maple and Pip</small></span></div>' +
    button('wear:berry', 'Wear the new outfit') +
    button('recipe:0', 'Open Maple’s recipe book', 'secondary wide'))
}

export function recipe(page: number) {
  const item = recipes[page]
  show('recipe', 'Maple’s recipe book · ' + (page + 1) + ' / ' + recipes.length, item.name,
    dish(item.id) + '<div class="accent">' + item.ingredients + '</div><p>' + item.recipe + '</p>' +
    '<p class="lettering">' + item.note + '</p>' +
    row(button(page ? 'recipe:' + (page - 1) : 'close', page ? 'Previous' : 'Close book', 'secondary'),
      button(page + 1 < recipes.length ? 'recipe:' + (page + 1) : 'close',
        page + 1 < recipes.length ? 'Next recipe' : 'Close book', 'primary')))
}
