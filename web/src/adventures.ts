import { collect, dishIds, dishes, prepareRecipe, serve, canSail, checkIn, checkOut, finds, findIds, furnishings, guestIds, hostFor, invited, islandIds,
  ready, requests, travellers, type Find, type Furnishing, type Guest } from './game/album'
import type { Save } from './game/progress'
import { forage } from './forage'
import { voyage } from './voyage'
import { exhibit, findUse, afterWalk, album, ferry, fieldNote, friends, greet, guestbook, mail } from './ui/album'
import { meet } from './ui/inn'
import type { Grounds } from './world/scene'
import type { makeWorld, Place } from './world/world'

type Actions = {
  resume: () => void
  sync: () => void
  save: () => void
  chime: (notes: number[]) => void
  notice: (message: string) => void
  shortcuts: () => boolean
}

export function makeAdventures(sc: Grounds, world: ReturnType<typeof makeWorld>, s: Save,
  { resume, sync, save, chime, notice, shortcuts }: Actions) {
  let cleanup: (() => void) | undefined
  let arrivalLetter: Guest | undefined
  let question: Find | undefined
  let preparing: Guest | undefined
  function roomGuide() {
    const a = s.album
    if (a.guest) return 'Visit ' + travellers[a.guest].name
    if (!preparing || !invited(a, preparing)) return 'Choose a guest'
    const left = requests(preparing).filter(([k, i]) => a.decor[k] !== i).map(([k, i]) => furnishings[k][i])
    return travellers[preparing].name + ' · ' + (left.join(' + ') || 'Ring the bell')
  }
  function furnish(key: Furnishing) {
    const a = s.album
    if (sc.room !== 'guest' || a.guest) return
    const i = (a.decor[key] + 1) % furnishings[key].length
    a.decor[key] = i
    sc.player.reach()
    chime([440 + i * 95, 659 + i * 88])
    save()
    notice(furnishings[key][i] + (preparing ? ' · ' + roomGuide() : ''))
  }
  function bell() {
    const a = s.album
    if (a.guest) greet(a)
    else if (preparing && invited(a, preparing)) mail(s, preparing, true)
    else guestbook(s)
  }
  function stop(interrupted = false) {
    cleanup?.()
    cleanup = undefined
    resume()
    world.refresh()
    sync()
    if (arrivalLetter && !interrupted) mail(s, arrivalLetter, false)
    arrivalLetter = undefined
  }
  function find(id: Find, together: boolean) {
    if (cleanup || (together && s.total < hostFor(id).at)) return
    resume()
    if (sc.room) return world.onGrounds(() => find(id, together))
    const first = !s.album.found.includes(id)
    cleanup = forage(sc, world, id, together, () => {
      collect(s.album, id)
      save()
      return first && s.album.found.length === findIds.length ? 'All six! A golden acorn awaits in the Nature Gallery.' : findUse(s.album, id)
    }, done => {
      stop()
      if (!done) return
      if (together) {
        question = id
        afterWalk(s, id)
      } else if (id === 'bottle' && first) mail(s, 'clover', false)
      else notice(first ? 'New exhibit · Take the lobby stairs to the Nature Gallery' : findUse(s.album, id))
    }, chime)
    sc.canvas.setAttribute('aria-label', finds[id].action + '. Use arrows or drag to steer. Escape ends the walk.')
  }
  function act(command: string, nearby?: Place) {
    const [name, id, answer] = command.split(':')
    const item = findIds.find(key => key === id)
    const guest = guestIds.find(key => key === id)
    const a = s.album
    switch (name) {
      case 'exhibit':
        if (sc.room === 'gallery' && nearby === id) exhibit(a, id)
        break
      case 'make':
        if (sc.room !== 'gallery' || nearby !== (id === 'strands' ? 'aquarium' : 'kitchen')) break
        if (!prepareRecipe(a, id)) break
        resume()
        sc.player.reach()
        save()
        chime([523, 659, 784])
        notice(id === 'strands' ? 'Shell ornament hung on the tank!' :
          (id === 'pie' ? dishes.pie : dishes.soup) + ' ready · Share at the guest room bell')
        break
      case 'give': {
        const dish = dishIds.find(d => d === id)
        if (sc.room !== 'guest' || nearby !== 'bell' || !dish || !serve(a, dish)) break
        save()
        chime([659, 784, 988])
        greet(a, dish)
        break
      }
      case 'album': album(s); break
      case 'field': if (item) fieldNote(s, item); break
      case 'friends': friends(s); break
      case 'friend':
        if (item && s.total >= hostFor(item).at) meet(hostFor(item), s)
        break
      case 'find':
      case 'join':
        if (item) find(item, name === 'join')
        break
      case 'answer':
        if (item && item === question && a.friends[item] === undefined && (answer === '0' || answer === '1')) {
          a.friends[item] = answer === '0' ? 0 : 1
          question = undefined
          save()
          chime([659, 784, 1047])
          afterWalk(s, item)
        }
        break
      case 'guests': guestbook(s); break
      case 'mail':
        if (guest && invited(a, guest)) mail(s, guest, sc.room === 'guest' && nearby === 'bell')
        break
      case 'prepare':
        if (guest && !a.guest && invited(a, guest)) {
          preparing = guest
          resume()
          sync()
          if (sc.room !== 'guest') notice('Take the lobby stairs to the guest room.')
          else notice(ready(a, guest) ? 'The room is ready. Ring the bell!' : 'Walk to a furnishing to change it.')
        }
        break
      case 'welcome':
        if (guest && sc.room === 'guest' && nearby === 'bell' && checkIn(a, guest)) {
          preparing = undefined
          resume()
          save()
          world.celebrate()
          chime([523, 659, 784, 1047])
          notice((a.stays.includes(guest) ? 'Welcome back, ' : 'Welcome, ') + travellers[guest].name + '!')
        }
        break
      case 'checkout': {
        if (sc.room !== 'guest' || nearby !== 'bell') break
        const visitor = checkOut(a)
        if (!visitor) break
        save()
        chime([784, 659, 523])
        mail(s, visitor, false)
        break
      }
      case 'ferry': ferry(s, !sc.room && nearby === 'jetty'); break
      case 'sail': {
        const trip = islandIds.find(key => key === id)
        if (!trip || !canSail(a, trip) || sc.room || nearby !== 'jetty' || cleanup) break
        resume()
        chime([440, 659, 880])
        cleanup = voyage(sc, world, trip, a.solved.includes(trip), () => stop(), () => {
          if (a.solved.includes(trip)) return
          a.solved.push(trip)
          arrivalLetter = trip === 'bay' ? 'pebble' : 'dusk'
          save()
        }, chime, shortcuts())
        break
      }
      default: return false
    }
    return true
  }
  return { act, find, stop, bell, furnish, roomGuide, get active() { return !!cleanup } }
}
