import { icon } from './icons'
import type { Task } from '../game/progress'

type HudState = {
  level: number
  acorns: number
  task: Task | undefined
  unread: boolean
  near: string
  room: string
  lobby: boolean
}

const tabs = ['Explore', 'Quests', 'Bag', 'Outfits', 'Map']

export function makeHud(host: HTMLElement, act: (name: string) => void) {
  host.innerHTML = `
    <div class="counters">
      <button data-act="profile" class="biscuit" title="Innkeeper profile">${icon('paw')}<span></span></button>
      <button data-act="bag" class="biscuit" title="Acorns">${icon('acorn')}<span></span></button>
      <button data-act="mail" class="biscuit">${icon('mail')}<i hidden></i></button>
    </div>
    <div class="interior-nav biscuit" hidden>
      <button data-act="back"></button>
      <button data-act="rooms"></button>
    </div>
    <div class="hud-notice" role="status" aria-live="polite"></div>
    <div class="dock">
      <button data-act="interact" class="biscuit" hidden>${icon('paw')}<span></span></button>
      <div class="quest-strip biscuit">
        <button data-act="quests">
          <span class="quest-art"></span>
          <span class="quest-copy"><small></small><strong></strong></span>
        </button>
        <button data-act="finish">${icon('check')}</button>
      </div>
      <nav aria-label="Main actions">
        ${tabs
          .map((label) => {
            const key = label.toLowerCase()
            return `<button class="biscuit" data-act="${key}">${icon(key)}${label}</button>`
          })
          .join('')}
      </nav>
    </div>`
  const find = (selector: string) => host.querySelector<HTMLElement>(selector)!
  const profile = find('[data-act=profile]')
  const wallet = find('.counters [data-act=bag]')
  const mail = find('[data-act=mail]')
  const interact = find('[data-act=interact]')
  const quest = find('.quest-strip [data-act=quests]')
  const finish = find('[data-act=finish]')
  const roomNav = find('.interior-nav')
  const message = find('.hud-notice')
  const art = find('.quest-art')

  host.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLButtonElement>('button[data-act]')
    if (button) act(button.dataset.act!)
  })

  let timeout: number
  return {
    set({ level, acorns, task, unread, near, room, lobby }: HudState) {
      roomNav.hidden = !room
      if (room) {
        find('[data-act=back]').textContent = lobby ? '← Grounds' : '← Lobby'
        find('[data-act=rooms]').textContent = room + ' ▾'
        find('[data-act=rooms]').setAttribute('aria-label', room + ' · Hotel directory')
      }
      profile.querySelector('span')!.textContent = 'Lv. ' + level
      profile.setAttribute('aria-label', 'Innkeeper profile, level ' + level)
      wallet.querySelector('span')!.textContent = String(acorns)
      wallet.setAttribute('aria-label', 'Bag, ' + acorns + (acorns === 1 ? ' acorn' : ' acorns'))
      mail.querySelector('i')!.hidden = !unread
      mail.setAttribute('aria-label', unread ? 'Mail, unread letter' : 'Mail')
      interact.hidden = !near
      interact.querySelector('span')!.textContent = near

      const illustration = !task ? 'plus' : /water|plant|garden/i.test(task.title) ? 'water' : 'quests'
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
    notice(text: string) {
      window.clearTimeout(timeout)
      message.textContent = text
      timeout = window.setTimeout(() => {
        message.textContent = ''
      }, 3000)
    },
  }
}
