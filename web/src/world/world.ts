import type { Grounds } from './scene'
import { makeNavigation, moveBy } from './navigation'
import { icon } from '../ui/icons'
import { floor, roomSpots, type Visit } from './hotel'
import { Save, wings } from '../game/progress'
import {
  bakery,
  clamp,
  distance,
  finds,
  ground,
  inn,
  mailbox,
  names,
  point,
  start,
  stops,
  type Point,
  type Stop,
  type Find,
} from './layout'

export type Place = Stop | Find | Visit
type Hooks = {
  near: (place?: Place) => void
  arrive: (place: Place) => void
  notice: (message: string) => void
  back: () => void
}
const stationArt: Record<Stop, { center: Point; height: number; width: number; icon: string }> = {
  inn: { center: inn, height: 2.7, width: 3.1, icon: 'key' },
  mail: { center: mailbox, height: 1, width: 0.79, icon: 'mail' },
  bakery: { center: bakery, height: 1.9, width: 2.47, icon: 'berry' },
  picnic: { center: point(2, 6.3), height: 0.22, width: 1.8, icon: 'bag' },
  dock: { center: point(3.35, 12.7), height: 0, width: 1.44, icon: 'shell' },
}
const places = Object.keys(stops) as Stop[]
const walkKeys = ['w', 'a', 's', 'd', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown']
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const speed = 4.7
const roomEntry = point(0, 2.35)

export function makeWorld(sc: Grounds, state: Save, hooks: Hooks) {
  const { canvas } = sc
  const markers = document.getElementById('markers')!
  const sheet = document.querySelector('dialog')!
  const route = makeNavigation()
  const keys = new Set<string>()
  const pointers = new Map<number, Point>()
  let pos = { ...start },
    yaw = 0,
    path: Point[] = [],
    destination: Place | undefined
  let insideSigns: ReturnType<typeof signsForRoom> = []
  let near: Place | undefined,
    showSigns = false,
    mailWaiting = true
  let drag: Point | undefined,
    origin: Point | undefined,
    pinch = 0
  let now = 0,
    last = 0,
    lastMove = 0
  let open = state.total >= wings[0].at
  let revealAt = 0
  sc.shop.setOpen(open)

  function label(className: string, html: string, go?: Place, title?: string) {
    const el = document.createElement(go ? 'button' : 'span')
    el.className = className
    el.innerHTML = html
    if (go) {
      el.dataset.place = go
      el.setAttribute('aria-label', title!)
      el.addEventListener('click', () => walk(go))
    }
    markers.append(el)
    return el
  }
  const signs = places.map((place) => {
    const art = stationArt[place]
    return {
      place,
      art,
      el: label(
        'place',
        icon(art.icon) + (place === 'bakery' ? 'Bakery' : names[place]),
        place,
        names[place],
      ),
    }
  })
  function signsForRoom(id: string) {
    return roomSpots(id).map((spot) => ({
      ...spot,
      el: label('place indoor', icon(spot.icon) + spot.name, spot.id, spot.name),
    }))
  }
  const sparks = sc.items.map((item) => ({
    ...item,
    el: label('spark', '✦', item.id, finds.find((f) => f.id === item.id)!.name),
  }))
  const letter = label('letter', icon('star'), 'mail', 'New mail')
  const goal = label('goal', '')
  const pad = label('pad', '<i></i>')

  function locate(el: HTMLElement, p: Point, y: number) {
    const { x, z } = sc.project(p, y)
    el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(z) + 'px) translate(-50%,-50%)'
  }
  function groundsPosition() {
    if (!sc.room) return pos
    return sc.room === 'bakery' ? stops.bakery : stops.inn
  }
  function visit(id: string) {
    stop()
    hooks.notice('')
    if (!id && revealAt) revealAt = now + 0.08
    for (const sign of insideSigns) sign.el.remove()
    insideSigns = id ? signsForRoom(id) : []
    showSigns = !!id
    pos = id ? roomEntry : groundsPosition()
    near = undefined
    sc.enter(id, state)
    sc.position(pos)
    yaw = 0
    lastMove = 0
    sc.player.update(now, 0.32, 0, 0)
    sc.frame(pos, 1)
    hooks.near()
    dirty = true
    if (!reduced.matches)
      canvas.animate([{ opacity: 0.46 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' })
  }
  function refresh() {
    if (wings.some((w) => w.id === sc.room && w.at > state.total)) visit('lobby')
    sc.player.dress(state.wearing)
    sc.furnish(state)
    sc.gifts.restore(state.total)
    sc.pip.root.visible = state.collected.length === finds.length
    sc.pip.pages.visible = state.cocoa
    for (const item of sparks) item.art.visible = !state.collected.includes(item.id)
    if (state.total < wings[0].at && open) {
      open = false
      revealAt = 0
      sc.shop.setOpen(false)
    }
    if (state.total >= wings[0].at && !open) {
      open = true
      revealAt = now + 0.08
    }
  }
  refresh()
  function nearby() {
    let found: Place | undefined
    if (sc.room) found = insideSigns.find((spot) => distance(spot.at, pos) < 1.08)?.id
    else {
      for (const item of sparks) if (item.art.visible && distance(item.at, pos) < 1.15) found = item.id
      if (!found)
        found = places.find((p) => distance(pos, stops[p]) < (p === 'dock' || p === 'picnic' ? 1.79 : 1.37))
    }
    if (found !== near) {
      near = found
      hooks.near(near)
    }
  }
  function overlays() {
    for (const { el, art } of signs) {
      el.hidden = !!sc.room || !showSigns
      if (!el.hidden) locate(el, art.center, art.height + 0.29)
    }
    for (const { el, prop, height } of insideSigns) {
      el.hidden = !showSigns
      if (showSigns) {
        const p = sc.project(prop, height)
        const half = el.offsetWidth * 0.5 + 6
        const x = clamp(p.x, half, canvas.clientWidth - half)
        el.style.transform =
          'translate(' + Math.round(x) + 'px,' + Math.round(p.z) + 'px) translate(-50%,-50%)'
      }
    }
    letter.hidden = !!sc.room || showSigns || !mailWaiting
    if (!letter.hidden) locate(letter, mailbox, 2.3)
    for (const item of sparks) {
      item.el.hidden = !!sc.room || !item.art.visible
      if (!item.el.hidden) locate(item.el, item.at, 1.25)
    }
    goal.hidden = !path.length
    if (path.length) {
      const p = path.at(-1)!
      locate(goal, p, sc.room ? 0.105 : ground(p.x, p.z) + 0.05)
    }
    pad.hidden = !drag
    if (drag && origin) {
      pad.style.transform = 'translate(' + origin.x + 'px,' + origin.z + 'px) translate(-50%,-50%)'
      ;(pad.firstElementChild as HTMLElement).style.transform =
        'translate(' + drag.x * 27 + 'px,' + drag.z * 27 + 'px)'
    }
  }
  function stop() {
    path = []
    destination = undefined
    keys.clear()
    pointers.clear()
    drag = origin = undefined
  }
  function zoom(value: number) {
    if (sc.room) showSigns = false
    sc.setZoom(value)
  }
  function walk(place: Place) {
    stop()
    showSigns = false
    const station = insideSigns.find((s) => s.id === place)
    if (station) path = [station.at]
    else {
      if (sc.room) visit('')
      const at = place in stops ? stops[place as Stop] : finds.find((item) => item.id === place)?.at
      if (!at) return
      path = route(pos, at)
    }
    destination = place
    canvas.focus({ preventScroll: true })
  }
  function tap(p: Point) {
    if (sc.room) {
      const at = sc.pick(p.x, p.z)
      const spot = insideSigns.find((s) => Math.abs(s.prop.x - at.x) < s.width && at.z < 0.17)
      if (spot) walk(spot.id)
      else {
        showSigns = false
        path = [floor(at)]
        destination = undefined
      }
      return
    }
    if (sc.pip.root.visible && distance(p, sc.project(sc.pip.root.position, 1.37)) < 35) {
      walk('picnic')
      return
    }
    const projected = sc.project(point(1, 0), 0).x - sc.project(point(0, 0), 0).x
    for (const item of sparks)
      if (item.art.visible && distance(p, sc.project(item.at, 0.45)) < Math.max(19, 0.78 * projected)) {
        walk(item.id)
        return
      }
    for (const place of ['mail', 'inn', 'bakery', 'picnic', 'dock'] as const) {
      const { center, height, width } = stationArt[place]
      const v = sc.project(center, height)
      const w = Math.max(place === 'mail' ? 15 : 0, width * projected)
      if (Math.hypot((p.x - v.x) / w, (p.z - v.z) / (w * (place === 'inn' ? 1.02 : 0.84))) < 1) {
        walk(place)
        return
      }
    }
    showSigns = false
    path = route(pos, sc.pick(p.x, p.z))
    destination = undefined
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || sheet.open) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, point(e.clientX, e.clientY))
    if (pointers.size === 1) {
      origin = point(e.clientX, e.clientY)
    } else {
      const [a, b] = pointers.values()
      pinch = distance(a, b) / sc.zoom()
      drag = origin = undefined
    }
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return
    const p = point(e.clientX, e.clientY)
    pointers.set(e.pointerId, p)
    if (pointers.size === 2 && pinch) {
      const [a, b] = pointers.values()
      zoom(distance(a, b) / pinch)
    } else if (origin) {
      const d = distance(p, origin)
      if (d > 10 || drag) {
        const factor = Math.max(d, 35)
        drag = point((p.x - origin.x) / factor, (p.z - origin.z) / factor)
        path = []
        destination = undefined
        showSigns = false
      }
    }
  })
  canvas.addEventListener('pointerup', (e) => {
    if (pointers.delete(e.pointerId) && origin && !drag && !sheet.open) tap(point(e.clientX, e.clientY))
    origin = drag = undefined
  })
  canvas.addEventListener('pointercancel', stop)
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.metaKey) return
      e.preventDefault()
      zoom(sc.zoom() * Math.exp(-e.deltaY * 0.0017))
    },
    { passive: false },
  )
  window.addEventListener('keydown', (e) => {
    if (sheet.open || e.ctrlKey || e.metaKey || e.altKey) return
    const k = e.key.toLowerCase()
    if (walkKeys.includes(k)) {
      keys.add(k)
      path = []
      destination = undefined
      showSigns = false
      e.preventDefault()
    } else if (k === 'e' && near && !e.repeat) hooks.arrive(near)
    else if (k === 'escape') {
      if (sc.room && !e.repeat) hooks.back()
      else showSigns = false
      stop()
    } else if (k === '0') zoom(1)
    else if (k === '+' || k === '=') zoom(sc.zoom() + 0.19)
    else if (k === '-') zoom(sc.zoom() - 0.19)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
  window.addEventListener('blur', stop)

  document.addEventListener('visibilitychange', () => {
    stop()
    last = 0
  })
  function advance(dt: number) {
    let reached: Place | undefined
    const before = pos
    const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
    if (keys.size || drag) {
      const v =
        drag ??
        point(key('d', 'arrowright') - key('a', 'arrowleft'), key('s', 'arrowdown') - key('w', 'arrowup'))
      const step = (speed * dt) / Math.max(1, Math.hypot(v.x, v.z))
      const slices = Math.ceil(step / 0.1)
      if (sc.room) pos = floor(point(pos.x + v.x * step, pos.z + v.z * step))
      else for (let i = 0; i < slices; i++) pos = moveBy(pos, (v.x * step) / slices, (v.z * step) / slices)
    } else if (path.length) {
      let left = speed * dt
      while (left > 0 && path.length) {
        const to = path[0],
          d = distance(pos, to)
        if (d <= left) {
          pos = path.shift()!
          left -= d
        } else {
          pos = point(pos.x + ((to.x - pos.x) * left) / d, pos.z + ((to.z - pos.z) * left) / d)
          break
        }
      }
      if (!path.length && destination) {
        reached = destination
        destination = undefined
      }
    }
    const moved = distance(before, pos)
    if (moved > 0.0001) {
      lastMove = now
      yaw = Math.atan2(pos.x - before.x, pos.z - before.z)
    } else if (now - lastMove > 1.1) yaw = 0
    sc.position(pos)
    sc.player.update(now, dt, dt ? moved / dt : 0, yaw)
    nearby()
    if (reached) hooks.arrive(reached)
  }
  let dirty = true,
    paused = false
  canvas.addEventListener('webglcontextlost', () => {
    paused = true
    stop()
    hooks.notice('Restoring the garden…')
  })
  canvas.addEventListener('webglcontextrestored', () => {
    paused = false
    dirty = true
    sc.resize()
    hooks.notice('Welcome back')
  })
  window.addEventListener('resize', () => {
    sc.resize()
    dirty = true
  })
  function tick(stamp: number) {
    requestAnimationFrame(tick)
    const dt = last ? clamp((stamp - last) * 0.001, 0, 0.105) : 0
    if (last && dt < 0.015) return
    last = stamp
    if (paused || (sheet.open && !dirty) || !canvas.clientWidth || !canvas.clientHeight) return
    dirty = false
    now += dt
    if (!sheet.open) advance(dt)
    const showing = !sc.room && revealAt > 0 && now >= revealAt
    if (showing) {
      if (now >= revealAt + 0.52) sc.shop.setOpen(true)
      if (now > revealAt + 2.84) revealAt = 0
    }
    const focusBakery = showing && !reduced.matches
    if (sc.room && showSigns) sc.frame(roomEntry, 1)
    else sc.frame(focusBakery ? bakery : pos, 1 - Math.exp(-dt * (showing ? 4 : 6)), focusBakery)
    overlays()
    sc.render(now)
  }
  tick(performance.now())
  return {
    walk,
    stop,
    refresh,
    visit,
    position: groundsPosition,
    spotLabel: (place: Place) => insideSigns.find((s) => s.id === place)?.name ?? '',
    mail: (show: boolean) => {
      mailWaiting = show
    },
    celebrate: () => {
      sc.player.celebrate()
      lastMove = 0
      yaw = 0
    },
    interact: () => {
      if (near) hooks.arrive(near)
    },
    explore: () => {
      showSigns = !showSigns
      sc.setZoom(1)
      hooks.notice(showSigns && !sc.room ? 'Choose a place to walk there' : '')
    },
  }
}
