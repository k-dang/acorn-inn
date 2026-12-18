import rooms from '../data/wings.json'

export function gameAssets(url) {
  const wings = rooms.map((w) => w.id)
  const art = { keeper: url('assets/models/keeper.glb', 'model/gltf-binary') }
  for (const name of [
    ...wings,
    'star',
    'friend',
    'home',
    'lobby',
    'pip',
    'desk',
    'room',
    'rose',
    'cocoa',
    'berrycocoa',
  ]) {
    art[name] = url('assets/artwork/' + name + '.webp')
  }
  for (const name of [...wings, 'keeper']) art['hat-' + name] = url('assets/portraits/' + name + '.webp')
  return art
}
