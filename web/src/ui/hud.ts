import { icon } from './icons'
import type { Task } from '../game/progress'

type HudState = {
  shortcuts: boolean
  level: number
  acorns: number
  task: Task | undefined
  near: string
  guide: string
  guideIcon: string
  room: string
}

const tabs = [
  ['Labels', 'labels'],
  ['Quests', 'quests'],
  ['Inn', 'inn', 'key'],
  ['Outfits', 'outfits'],
  ['Scrapbook', 'album'],
  ['Map', 'map'],
]

export function controls(shortcuts: boolean) {
  const guide = [
    ['paw', 'Move', 'Tap or drag', '<kbd>WASD</kbd> <kbd>Arrows</kbd>'],
    ['key', 'Interact or exit', 'Tap the nearby action', '<kbd>E</kbd>'],
    ['labels', 'Show labels', 'Tap Labels', '<kbd>L</kbd>'],
    ['zoom', 'Zoom', 'Pinch or scroll', '<kbd>+</kbd> <kbd>−</kbd>'],
    ['back', 'Leave or close', 'Use the exit arrows or ×', '<kbd>Esc</kbd>'],
  ]
  return `<ul class="controls">${guide.map(([art, action, hint, keys]) =>
    `<li>${icon(art)}<div><strong>${action}</strong><small>${hint}</small></div><div>${keys}</div></li>`,
  ).join('')}</ul>
    <div class="quest-reward">${icon('quests')} One real-life task <span aria-hidden="true">→</span>
      <span class="visually-hidden">earns</span> ${icon('acorn')} 1 acorn</div>
    <details class="keyboard-help">
      <summary>Keyboard shortcuts</summary>
      <div><kbd>?</kbd> Controls · <kbd>0</kbd> Reset zoom</div>
      <div><kbd>Tab</kbd> Next · <kbd>Shift</kbd> + <kbd>Tab</kbd> Previous</div>
      <div><kbd>Enter</kbd> Select</div>
      <label><input type="checkbox" name="shortcuts" ${shortcuts ? 'checked' : ''}>Single-character shortcuts</label>
      <small>Applies to letters, numbers and symbols this session.</small>
    </details>`
}

export function makeHud(host: HTMLElement, act: (name: string) => void) {
  host.innerHTML = `
    <div class="counters">
      <button data-act="profile" class="biscuit" title="Innkeeper profile">${icon('paw')}<span></span></button>
      <button data-act="help" class="biscuit" aria-label="Controls">?</button>
      <button data-act="wallet" class="biscuit" title="Spend acorns on outfits">${icon('acorn')}<span></span></button>
    </div>
    <div class="hud-notice" role="status" aria-live="polite"></div>
    <div class="visually-hidden" role="status" id="location"></div>
    <div class="dock">
      <button data-act="interact" class="biscuit" hidden>${icon('paw')}<span></span></button>
      <button data-act="guide" class="biscuit" hidden><span></span></button>
      <div class="quest-strip biscuit">
        <button data-act="quests">
          <span class="quest-art"></span>
          <span class="quest-copy"><small></small><strong></strong></span>
        </button>
        <button data-act="finish">${icon('check')}</button>
      </div>
      <nav aria-label="Main actions">
        ${tabs
          .map(([label, action, art = action]) =>
            `<button class="biscuit" data-act="${action}">${icon(art)}${label}</button>`)
          .join('')}
      </nav>
    </div>`
  const find = (selector: string) => host.querySelector<HTMLElement>(selector)!
  const labels = find('[data-act=labels]')
  labels.setAttribute('aria-pressed', 'false')
  const help = find('[data-act=help]')
  const profile = find('[data-act=profile]')
  const wallet = find('.counters [data-act=wallet]')
  const interact = find('[data-act=interact]')
  const guide = find('[data-act=guide]')
  const quest = find('.quest-strip [data-act=quests]')
  const finish = find('[data-act=finish]')
  const message = find('.hud-notice')
  const location = find('#location')
  const art = find('.quest-art')

  host.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-act]')
    if (button) act(button.dataset.act!)
  })

  let timeout: number
  return {
    set({ level, acorns, task, near, guide: hint, guideIcon, room, shortcuts }: HudState) {
      help.title = shortcuts ? 'Controls (?)' : 'Controls'
      labels.title = shortcuts ? 'Show or hide labels (L)' : 'Show or hide labels'
      if (shortcuts) {
        help.setAttribute('aria-keyshortcuts', '?')
        labels.setAttribute('aria-keyshortcuts', 'L')
      } else {
        help.removeAttribute('aria-keyshortcuts')
        labels.removeAttribute('aria-keyshortcuts')
      }
      host.classList.toggle('indoors', Boolean(room))
      profile.querySelector('span')!.textContent = 'Lv. ' + level
      profile.setAttribute('aria-label', 'Innkeeper profile, level ' + level)
      wallet.querySelector('span')!.textContent = String(acorns)
      wallet.setAttribute('aria-label', 'Outfits, ' + acorns + (acorns === 1 ? ' acorn' : ' acorns'))
      interact.hidden = !near
      guide.hidden = !!near || !hint
      if (hint && guide.dataset.icon !== guideIcon) {
        guide.dataset.icon = guideIcon
        guide.innerHTML = icon(guideIcon) + '<span></span>'
      }
      guide.querySelector('span')!.textContent = hint
      interact.querySelector('span')!.textContent = near
      const description = (room || 'Inn grounds') + (near ? '. Nearby · ' + near : '') +
        (near && shortcuts ? '. Press E to interact.' : '')
      if (location.textContent !== description) location.textContent = description

      const illustration = !task ? 'plus'
        : /drink.*water/i.test(task.title) ? 'glass'
        : /water|plant|garden/i.test(task.title) ? 'water' : 'quests'
      if (art.dataset.icon !== illustration) {
        art.dataset.icon = illustration
        art.innerHTML = icon(illustration)
      }
      quest.querySelector('small')!.textContent = !task
        ? 'Quest book'
        : task.daily
          ? 'Daily quest'
          : 'Today’s quest'
      quest.querySelector('strong')!.textContent = task?.title ?? 'Add a task'
      quest.title = task?.title ?? 'Add a task'
      finish.hidden = !task
      finish.setAttribute('aria-label', task ? 'Complete ' + task.title : 'Complete quest')
    },
    labels(visible: boolean) {
      labels.setAttribute('aria-pressed', String(visible))
    },
    notice(text: string) {
      window.clearTimeout(timeout)
      message.textContent = text
      timeout = window.setTimeout(() => {
        message.textContent = ''
      }, 3000)
    },
  }
}
