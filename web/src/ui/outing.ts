import { icon } from './icons'
import { distance, type Point } from '../world/layout'
import type { Grounds } from '../world/scene'

export function outing(sc: Grounds, symbol: string, leave: () => void) {
  const hud = document.createElement('div')
  hud.className = 'outing'
  hud.innerHTML = `
    <div class="outing-top biscuit">${icon(symbol)}<span></span><button aria-label="Stop and return to the story">×</button></div>
    <div class="outing-guide biscuit" role="status"><strong></strong><span></span><progress aria-label="Activity progress" max="1"></progress></div>
    <div class="outing-direction" aria-hidden="true">➤</div>`
  const chapter = hud.querySelector('span')!
  const title = hud.querySelector('strong')!
  const detail = hud.querySelector('.outing-guide span')!
  const bar = hud.querySelector('progress')!
  const arrow = hud.querySelector<HTMLElement>('.outing-direction')!
  hud.querySelector('button')!.onclick = leave

  function guide(name: string, hint: string, value?: number) {
    title.textContent = name
    detail.textContent = hint
    bar.hidden = value === undefined
    bar.value = value ?? 0
  }

  function direct(pos: Point, target?: Point) {
    arrow.hidden = !target || distance(pos, target) < 0.23
    if (target && !arrow.hidden) {
      const a = Math.atan2((target.z - pos.z) * 0.6, target.x - pos.x)
      const center = sc.project(pos, 0.5)
      arrow.style.transform = `translate(${center.x + 64 * Math.cos(a)}px,${center.z + 64 * Math.sin(a)}px) translate(-50%,-50%) rotate(${a}rad)`
    }
  }
  return { hud, chapter, title, bar, arrow, guide, direct }
}
