import rooms from '../data/wings.json'
import outfits from '../data/outfits.json'

export function gameAssets(url) {
  const wings = rooms.map((w) => w.id)
  const art = {
    keeper: url('assets/models/keeper.glb'),
    residents: url('assets/models/residents.glb'),
  }
  for (const name of [
    ...wings,
    'star',
    'friend',
    'home',
    'lobby',
    'fable',
    'pip',
    'desk',
    'mail',
    'mailtall',
    'outside',
    'outsidetall',
    'cocoa',
    'berrycocoa',
  ]) {
    art[name] = url('assets/artwork/' + name + '.webp')
  }
  for (const name of [...wings, ...outfits.map((o) => o.id), 'keeper'])
    art['hat-' + name] = url('assets/portraits/' + name + '.webp')
  return art
}
