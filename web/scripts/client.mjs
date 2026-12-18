import { gameAssets } from './assets.mjs'

document.getElementById('resources').textContent = JSON.stringify(gameAssets(path => path))
await import('../src/main.ts')
