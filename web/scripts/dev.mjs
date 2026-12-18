import { buildGame } from './build.mjs'

const server = Bun.serve({
  hostname: '127.0.0.1',
  port: 3000,
  routes: {
    '/': async () => new Response(await buildGame(), {
      headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
    }),
  },
  fetch: () => new Response('Not found', { status: 404 }),
})
console.log('The Little Acorn Inn', server.url.href)
