import { gameAssets } from './assets.mjs'
import '../src/ui/dev.css'

document.getElementById('resources').textContent = JSON.stringify(gameAssets(path => path))
await import('../src/ui/dev.ts')
