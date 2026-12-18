import {
  type Point,
  type Stop,
  point,
  inn,
  bakery,
  picnic,
  mailbox,
  dock,
  bridge,
  names,
  river,
  halfWidth,
  coast,
  trees,
  stones,
  trails,
  fence,
  randomSequence,
  clamp,
} from '../world/layout'

// One world metre takes up twelve units of paper. All landmarks, paths and
// shores use the playable layout, with room for the pier at the bottom.
const paper = ({ x, z }: Point) => [195 + x * 12, 120 + z * 12]
const xy = (p: Point) =>
  paper(p)
    .map((n) => n.toFixed(1))
    .join(' ')
function trail(points: Point[]) {
  let d = 'M' + xy(points[0])
  for (let i = 1; i < points.length - 1; i++) {
    const a = points[i],
      b = points[i + 1]
    d += 'Q' + xy(a) + ' ' + xy(point((a.x + b.x) / 2, (a.z + b.z) / 2))
  }
  return d + 'L' + xy(points[points.length - 1])
}

function shore(side: number) {
  const bank: Point[] = [],
    beach: Point[] = []
  for (let z = -11; z < 14; z += 0.29) {
    const x = river(z) + side * halfWidth(z)
    if (z >= coast(x)) break
    bank.push(point(x, z))
  }
  for (let x = bank[bank.length - 1].x; Math.abs(x) < 17; x += side * 0.29) {
    beach.push(point(x, coast(x)))
  }
  return [...bank, ...beach, point(17 * side, 17)]
}

function landscape() {
  const rand = randomSequence(140)
  const stream = 'M' + [...shore(-1), ...shore(1).reverse()].map(xy).join('L') + 'Z'
  const sand = Array.from({ length: 118 }, (_, i) => {
    const x = i * 0.3 - 17
    return xy(point(x, coast(x)))
  }).join('L')
  const paths = trails.map(trail).join('')
  return `
    <defs>
      <linearGradient id="atlas-grass" x2=".3" y2="1">
        <stop stop-color="#c4db88"/><stop offset=".45" stop-color="#e4ed9d"/><stop offset="1" stop-color="#aed676"/>
      </linearGradient>
      <linearGradient id="atlas-blue" x2="0" y2="1">
        <stop stop-color="#68c3c1"/><stop offset=".58" stop-color="#9cdecf"/><stop offset="1" stop-color="#66bebd"/>
      </linearGradient>
      <pattern id="atlas-waves" width="44" height="29" patternUnits="userSpaceOnUse">
        <path d="M2 6q4 3 8 0t8 0M24 21q3 2 7 0t7 0" fill="none" stroke="#f7fbd9" stroke-opacity=".65" stroke-width="1.4"/>
      </pattern>
      <g id="atlas-tree" stroke="#708e52" stroke-width="1.2">
        <ellipse cy="3" rx="14" ry="4" fill="#789034" opacity=".3" stroke="none"/>
        <path fill="#a76b3d" d="M-2 3V-9H2V3Z"/>
        <path fill="currentColor" d="M-6-3C-17-2-18-18-10-20C-10-33 8-35 10-21C20-15 14-3 6-3Q0 1-6-3Z"/>
        <path d="M-9-16L-5-19M-3-24Q0-27 4-23" fill="none" stroke="#fff4b6" stroke-width="2"/>
      </g>
      <g id="atlas-bloom">
        <path d="M0 0h.2M-3 0h.1M3 0h.1M0-3h.1M0 3h.1" stroke="#ffffdf" stroke-width="4"/>
        <circle r="1.9" fill="#e9a043"/>
      </g>
    </defs>
    <rect width="390" height="320" fill="url(#atlas-grass)"/>
    <path d="M0 120Q55 91 85 133T183 197T300 173T390 128V281H0Z" fill="#afcf6c" opacity=".5"/>
    <path d="M0 68Q80 50 132 80T268 90T390 57V0H0Z" fill="#95c771" opacity=".6"/>
    <path d="M${sand}" fill="none" stroke="#fbe5aa" stroke-width="61"/>
    <g fill="none">
      <path d="${paths}" stroke="#c0a357" stroke-opacity=".55" stroke-width="20"/>
      <path d="${paths}" stroke="#ffedbc" stroke-width="17"/>
      <path d="${paths}" stroke="#edc98d" stroke-width="2.3" stroke-dasharray=".5 7"/>
    </g>
    ${Array.from({ length: 110 }, () => {
      const x = rand() * 390,
        y = rand() * 217
      return `<path d="M${x | 0} ${y | 0}l2 3 3-4" stroke="#7da046" stroke-opacity=".35" stroke-width="1.5" fill="none"/>`
    }).join('')}
    <path d="${stream}" fill="url(#atlas-blue)" stroke="#fffbdc" stroke-width="5"/>
    <path d="${stream}" fill="url(#atlas-waves)" stroke="#66ada2" stroke-width="1"/>
    ${stones.map(([x, z, r]) => `<ellipse transform="translate(${xy(point(x, z))})" rx="${r * 12}" ry="${r * 9}" fill="#ccb895" stroke="#fff2c7"/>`).join('')}
    ${fence
      .map(
        (row) => `
      <path d="${trail(row)}" fill="none" stroke="#ba8845" stroke-width="3"/>
      <path d="${trail(row)}" fill="none" stroke="#fff0bb" stroke-dasharray="1 8" stroke-width="6"/>`,
      )
      .join('')}
    ${[...trees]
      .sort((a, b) => a[1] - b[1])
      .map(
        ([x, z, s, t]) => `
      <use href="#atlas-tree" color="${['#84b959', '#f8af9c', '#a8c851', '#58985f'][t]}" transform="translate(${xy(point(x, z))}) scale(${s})"/>`,
      )
      .join('')}
    ${[
      [23, 98],
      [34, 105],
      [73, 128],
      [149, 140],
      [83, 41],
      [178, 44],
      [135, 204],
      [144, 212],
      [193, 241],
      [299, 146],
      [356, 111],
      [363, 102],
      [258, 195],
      [65, 208],
      [190, 88],
    ]
      .map(
        ([x, y]) => `
      <use href="#atlas-bloom" transform="translate(${x} ${y})"/>`,
      )
      .join('')}
    <g transform="translate(${xy(bridge)})" stroke="#a4753b">
      <rect x="-26" y="-10" width="52" height="20" rx="2" fill="#efbb77"/>
      <path d="M-18-10V10M-9-10V10M0-10V10M9-10V10M18-10V10" stroke-width="1.6"/>
      <path d="M-26-9H26M-26 9H26" stroke-width="3"/>
      <path d="M-25-9h.1M25-9h.1M-25 9h.1M25 9h.1" stroke="#ffebba" stroke-width="6"/>
    </g>
    <g transform="translate(39 281)" fill="#fff7d2" stroke="#6f997f" stroke-width="1.6">
      <circle r="19"/><path d="M-13 0H13M0-13V13"/>
      <g transform="rotate(28)"><path d="M0-15 5 0H-5Z" fill="#e96542" stroke="#a75c35"/><path d="M0 15 5 0H-5Z" fill="#6bb2b7"/></g>
    </g>`
}

const landmarks = {
  inn: `
    <path d="M55 22V6H65V29" fill="#dda377"/>
    <path d="M12 25H68V47Q68 55 40 55Q12 55 12 47Z" fill="#ffe7b0"/>
    <path d="M35 54V42A10 10 0 0 1 55 42V54Z" fill="#71b577"/>
    <circle cx="50" cy="46" r="1.8" fill="#fff6a0" stroke="none"/>
    <circle cx="23" cy="40" r="7" fill="#81afa7"/>
    <path d="M23 34V46M17 40H29" stroke="#ffe097" stroke-width="2.4"/>
    <path d="M6 26Q13 8 40 7Q66 7 74 26Q66 34 57 28Q51 34 40 28Q30 34 23 28Q13 33 6 26Z" fill="#ed6950"/>
    <path d="M14 17Q22 4 40 6Q58 4 66 17Q55 24 49 17Q40 23 32 17Q23 23 14 17Z" fill="#ff8870"/>
    <path d="M40 4Q30-2 23 6Q30 13 40 9Q51 14 57 6Q50-1 40 4Z" fill="#99c650"/>`,
  mail: `
    <path d="M35 54V32H44V54" fill="#dfa35a"/>
    <path d="M12 39V23Q12 8 26 8H53Q67 8 67 23V39Z" fill="#ee664a"/>
    <path d="M12 39V23Q12 8 26 8T40 23V39Z" fill="#ff9070"/>
    <path d="M20 24H32M51 24V3H65V11H51" stroke-width="3" fill="#ffd45b"/>
    <path d="M35 47V29H62V47Z" fill="#fff8d9"/>
    <path d="M35 29L48 40 62 29" fill="none"/>`,
  picnic: `
    <path d="M5 45 16 21 68 28 74 55Z" fill="#fff1ce"/>
    <path d="M23 25 17 45M40 27 38 47M56 30 58 50M13 32 67 39M10 41 69 48" stroke="#ff9987" stroke-width="5" opacity=".9" fill="none"/>
    <path d="M29 18Q30-7 47 10Q49 13 49 18" fill="none" stroke-width="4"/>
    <path d="M18 18H57L53 40Q37 44 22 40Z" fill="#e9a74c"/>
    <path d="M24 27H52M25 33H51M30 21V40M44 21V40" stroke="#b67029" fill="none"/>
    <rect x="16" y="16" width="43" height="7" rx="3" fill="#ffd472"/>
    <circle cx="60" cy="37" r="8" fill="#f56141"/><path d="M58 30Q63 21 69 27Q65 33 58 30Z" fill="#92b849"/>`,
  dock: `
    <path d="M15 3H46V51H15Z" fill="#f2c580"/>
    <path d="M15 11H46M15 19H46M15 27H46M15 35H46M15 43H46" stroke="#b77b49" stroke-width="1.8"/>
    <path d="M15 5h.1M45 5h.1M15 49h.1M45 49h.1" stroke-width="9"/>
    <path d="M15 5h.1M45 5h.1M15 49h.1M45 49h.1" stroke="#ffe1a8" stroke-width="5"/>
    <g transform="rotate(16 60 34)">
      <path d="M60 12Q40 27 50 50Q60 56 70 50Q80 27 60 12Z" fill="#ffebbd"/>
      <path d="M60 19Q49 31 54 46Q60 50 66 46Q71 31 60 19Z" fill="#52b7ae"/>
      <path d="M52 35H68" stroke="#ffedbc" stroke-width="4"/>
    </g>`,
}

function stall(open: boolean) {
  return `
    <path d="M12 19H68V54H12Z" fill="#e3a154"/>
    <path d="M18 21H62V39H18Z" fill="#8c5833"/>
    ${
      open
        ? `<path d="M18 36Q22 22 30 32Q38 23 42 35Q52 24 61 34V40H18Z" fill="#ffcd72"/>
      <path d="M46 36Q38 26 48 25Q58 26 51 36Z" fill="#fc7057"/>`
        : `<path d="M16 24H64V40H16Z" fill="#ad7144"/><path d="M18 30H62M18 35H62" stroke="#d89d61"/>
      <path d="M34 34V31A6 6 0 0 1 46 31V34" fill="none"/>
      <rect x="30" y="33" rx="3" width="20" height="15" fill="#ffcd49"/>
      <path d="M40 39V42" stroke-width="4"/>`
    }
    <path d="M8 19 14 4H66L72 19Q67 28 59 21Q53 28 46 21Q40 27 34 21Q26 27 21 21Q14 27 8 19Z" fill="#fff5cd"/>
    <path d="M9 19 15 5H25L21 20Q14 26 9 19ZM34 5H46V20Q40 26 34 20ZM55 5H65L71 19Q66 26 59 20Z" fill="#f2765c" stroke="none"/>`
}

const stops: [Stop, Point, string, number, number][] = [
  ['inn', inn, 'Inn', -27, -2],
  ['mail', mailbox, 'Mail', 7, 14],
  ['bakery', bakery, 'Bakery', 10, -1],
  ['picnic', picnic, 'Picnic', 15, -1],
  ['dock', dock, 'Pier', 8, 3],
]

// Fit the portrait into the nearest open patch, even on arrival at a stop.
function portrait(x: number, y: number) {
  for (let r = 23; r < 100; r += 9) {
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6
      const u = x + Math.sin(angle) * r,
        v = y - Math.cos(angle) * r
      if (u < 21 || v < 21 || u > 369 || v > 299) continue
      if (
        stops.every(([, p, , dx, dy]) => {
          const [sx, sy] = paper(p)
          return Math.abs(u - sx - dx) > 54 || Math.abs(v - sy - dy) > 53
        })
      )
        return [u, v]
    }
  }
  return [clamp(x, 21, 369), clamp(y - 23, 21, 299)]
}
function pin(player: Point) {
  const [x, y] = paper(player)
  const [u, v] = portrait(x, y)
  return `
    <path d="M${x} ${y}L${u} ${v}" stroke="#fff9dd" stroke-width="6"/>
    <path d="M${x} ${y}L${u} ${v}" stroke="#bc4228" stroke-width="2.5"/>
    <circle cx="${x}" cy="${y}" r="4" fill="#da462b" stroke="#fff9df" stroke-width="1.5"/>
    <g transform="translate(${u} ${v})">
      <circle r="17" fill="#df583a" stroke="#fffdf0" stroke-width="2"/>
      <path d="M-12-2-12-12-5-8Q0-10 5-8L12-12V-2Q16 11 0 11T-12-2Z" fill="#fff8e8" stroke="#744832" stroke-width="1.5"/>
      <path d="M-5-7-4-4M0-8V-4M5-7 4-4" stroke="#a39486" stroke-width="2"/>
      <path d="M-9-1-3 0Q-8 7-9-1M9-1 3 0Q8 7 9-1M-2 3H2L0 5" fill="#543220"/>
    </g>`
}

export function groundsMap(player: Point, bakeryOpen: boolean): string {
  const buttons = stops.map(([id, at, label, dx, dy]) => {
    const [x, y] = paper(at)
    const title = names[id] + (id === 'bakery' && !bakeryOpen ? ' (closed)' : '')
    return `<button type="button" data-go="${id}" title="${title}" aria-label="Walk to ${title}"
        style="left:${((x + dx) / 390) * 100}%;top:${((y + dy) / 320) * 100}%">
      <svg aria-hidden="true" viewBox="0 0 80 58" stroke="#6a4022" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
        ${id === 'bakery' ? stall(bakeryOpen) : landmarks[id]}
      </svg><span>${label}</span>
    </button>`
  })
  return `<div class="grounds-map">
    <svg viewBox="0 0 390 320" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">${landscape()}${pin(player)}</svg>
    ${buttons.join('')}
  </div>`
}
