// Shared pigments keep the brass, lacquer, and paper consistent at every size.
const pigments: Record<string, string[]> = {
  gold: ['#fff49d', '#ffc746', '#d97713'],
  brass: ['#ffdf86', '#e8a242', '#b8611a'],
  leather: ['#c4772b', '#9a4c17', '#803a10'],
  paper: ['#fffefa', '#fff2d0', '#efc88c'],
  red: ['#ffab8b', '#ff6450', '#da3d28'],
  aqua: ['#bbefec', '#80c4c8', '#58a3ac'],
  leaf: ['#dcf084', '#9fcd45', '#529539'],
  rose: ['#fff6ee', '#ffb3a3', '#ed736c'],
  brown: ['#a96327', '#9b5013', '#87440e'],
}

const paw = `
  <ellipse cx="16" cy="42" rx="10" ry="12" transform="rotate(-24 16 42)"/>
  <ellipse cx="36" cy="24" rx="10" ry="13" transform="rotate(-15 36 24)"/>
  <ellipse cx="60" cy="24" rx="10" ry="13" transform="rotate(15 60 24)"/>
  <ellipse cx="80" cy="42" rx="10" ry="12" transform="rotate(24 80 42)"/>
  <path d="M48 40C34 40 20 59 20 72Q21 87 38 83Q48 79 58 83C77 87 81 73 71 58Q61 40 48 40Z"/>`

const drawings = new Map(
  Object.entries({
    glass: `
      <path fill="#fffcf0" d="M18 13H78L69 83Q48 90 27 83Z"/>
      <path fill="url(#aqua)" d="M24 36Q34 31 48 36T72 36L66 78Q48 84 30 78Z"/>
      <ellipse cx="48" cy="13" rx="30" ry="6" fill="#e5faf7"/>
      <path d="M31 25L36 68" stroke="white" stroke-width="5"/>
      <circle cx="53" cy="49" r="5" fill="white" stroke="none"/>
      <circle cx="59" cy="63" r="3" fill="white" stroke="none"/>`,
    labels: `
    <g transform="rotate(13 48 51)">
      <rect x="39" y="3" width="18" height="17" rx="6" fill="url(#brass)"/>
      <rect x="45" y="9" width="6" height="11" rx="2" fill="#fff2ce" stroke-width="2"/>
      <ellipse cx="48" cy="55" rx="40" ry="38" fill="url(#leather)"/>
      <ellipse cx="48" cy="51" rx="40" ry="38" fill="url(#brass)"/>
      <ellipse cx="48" cy="51" rx="34" ry="32" fill="url(#paper)" stroke="#b27336" stroke-width="2"/>
      <path d="M48 23v4m0 48v4M18 51h4m52 0h4M27 31l3 3m36 34 3 3M27 71l3-3m36-34 3-3" stroke="#a76123" stroke-width="2.3"/>
      <g transform="rotate(26 48 51)" stroke-width="1.2">
        <path d="M48 24 39 51 57 51Z" fill="url(#red)" stroke="#ba4328"/>
        <path d="M48 78 57 51 39 51Z" fill="#4d99b8" stroke="#316383"/>
        <path d="M48 24v54l9-27Z" fill="#6c1c0b" opacity=".2" stroke="none"/>
        <circle cx="48" cy="51" r="3.6" fill="#fff9e5" stroke="#a45621"/>
      </g>
      <path d="M18 32q10-15 30-16" stroke="#fff6b0" stroke-width="2.3"/>
    </g>`,
    quests: `
    <g transform="rotate(-33 47 49)">
      <path d="M12 36Q42 49 76 32Q88 31 91 56L12 60Z" fill="#f3c88d"/>
      <path d="M13 31Q41 37 79 29C90 28 95 48 90 59Q88 63 78 62Q52 57 16 68Z" fill="url(#paper)"/>
      <path d="M18 34Q39 38 71 32" stroke="#fffde8" stroke-width="3"/>
      <path d="M21 64Q54 53 85 58" stroke="#c9813e" stroke-width="2"/>
      <ellipse cx="15" cy="49.5" rx="12" ry="18.5" fill="#e6b678"/>
      <path d="M9 62C16 72 24 57 18 45S6 43 9 51Q13 59 14 51" stroke="#aa6e39" stroke-width="2.4"/>
      <g fill="url(#red)" stroke="#812e18" stroke-width="2.4">
        <path d="M48 56 54 86 60 80 67 80 54 54Z"/>
        <path d="M43 59 35 85 42 82 47 87 51 57Z"/>
        <path d="M42 32Q51 27 57 42Q60 52 55 60L45 61Q52 43 42 32Z"/>
      </g>
      <path d="M49 34q6 5 6 14" stroke="#ffc59a" stroke-width="2.5"/>
    </g>`,
    album: `
    <g transform="rotate(-9 48 48)">
      <rect x="15" y="12" width="67" height="77" rx="9" fill="url(#leather)"/>
      <rect x="16" y="66" width="64" height="19" rx="7" fill="url(#paper)"/>
      <rect x="15" y="6" width="67" height="70" rx="8" fill="url(#aqua)"/>
      <path d="M27 7V75" stroke="#316648"/>
      <path d="M57 79V93L64 88L71 93V79Z" fill="url(#red)" stroke-width="2"/>
      <g transform="rotate(8 54 40)">
        <rect x="34" y="19" width="40" height="44" rx="3" fill="url(#paper)" stroke-width="2"/>
        <path d="M54 54C27 38 48 25 54 35C61 25 80 38 54 54Z" fill="url(#red)" stroke-width="2"/>
      </g>
    </g>`,
    bag: `
    <g transform="rotate(8 48 48)">
      <path fill="url(#leather)" d="M59 23L76 22Q83 23 91 60Q94 77 73 80L65 72Q85 70 82 61L71 26Z"/>
      <path fill="url(#brass)" d="M34 25V17Q34 6 47 6H54Q65 6 65 19V25H56V20Q56 15 51 15H47Q42 15 42 19V25Z"/>
      <path fill="url(#leather)" d="M17 29Q21 21 30 21L71 21Q75 22 76 30L80 73Q81 86 66 87H18Q5 86 6 74Z"/>
      <path fill="url(#brass)" stroke-width="2" d="M17 32Q7 70 9 77Q11 85 25 85H59Q66 85 66 76L65 41Z"/>
      <path d="M20 80Q39 84 58 81" stroke="#be671b" stroke-width="2"/>
      <path d="M10 47Q6 57 17 58L54 59Q66 60 66 47V45H11Z" fill="#a64b12" stroke="none"/>
      <path fill="url(#brass)" d="M71 22Q67 21 66 32L64 44Q62 54 55 54H18Q5 54 9 42L14 29Q17 21 26 21Z"/>
      <path d="M17 32Q20 24 27 24L57 24" stroke="#ffe995" stroke-width="2.5"/>
      <rect x="29" y="43" width="14" height="22" rx="3.5" fill="url(#gold)" stroke-width="2"/>
      <path d="M33 55H39" stroke="#87400d" stroke-width="3.5"/>
      <path d="M32 48V46H40" stroke="#fff697" stroke-width="2"/>
    </g>`,
    outfits: `
    <path fill="url(#paper)" d="M34 14Q21 16 3 35Q1 38 6 45L14 54Q18 57 23 51L17 77Q15 82 21 83Q48 91 75 83Q81 82 79 77L73 51Q78 57 82 54L90 45Q95 38 93 35Q75 16 62 14Q48 22 34 14Z"/>
    <path d="M33 14Q33 29 48 29T63 14Q48 22 33 14Z" fill="#f7bd98" stroke-width="2"/>
    <g stroke="#f5a280" stroke-width="2.4"><path d="M30 17Q31 32 48 32T66 17M20 76Q48 85 76 76M6 36Q10 46 18 51M90 36Q86 46 78 51"/></g>
    <path d="M23 51 25 37M73 51 71 37" stroke="#c68754" stroke-width="1.6"/>
    <g transform="translate(29 35) scale(.4)" stroke="none" fill="url(#red)">${paw}</g>`,
    map: `
    <path fill="url(#paper)" d="M5 80Q3 83 9 83L28 78 50 85 71 79 86 82Q90 83 90 79L94 27Q94 21 89 23L73 27 55 25 35 17 17 22Q13 23 12 28Z"/>
    <path fill="#dcde7d" stroke="none" d="M11 76 28 72 50 79 71 73 84 76 88 29 70 32 54 31 35 23 18 28Z"/>
    <path fill="#a6bf4d" stroke="none" d="M13 61Q32 55 47 64L55 58 67 65Q79 62 86 51L84 76 71 73 50 79 28 72 11 76Z"/>
    <path fill="#7da63f" stroke="none" d="M17 48 31 32 36 41 40 37 49 51Z"/>
    <path fill="#886a0e" stroke="none" opacity=".24" d="M35 23 28 72 50 79 54 31ZM71 73 84 76 88 29 74 33Z"/>
    <path d="M39 65Q32 51 48 57T72 48" stroke="#d57734" stroke-width="3" stroke-dasharray="4 5"/>
    <path d="M72 6C55 5 50 24 59 34L70 47Q72 50 75 46L87 28Q95 9 72 6Z" fill="url(#red)"/>
    <circle cx="72" cy="22" r="7" stroke="none" fill="#fff9ea"/>
    <path d="M59 19Q62 9 74 10" stroke="#ffdfb3" stroke-width="2"/>`,
    acorn: `
    <g transform="rotate(-22 48 48)">
      <path d="M46 29Q47 16 37 12Q31 7 39 4Q52 2 56 27Z" fill="url(#leather)"/>
      <path d="M43 22Q35 3 8 12Q17 34 40 29L20 16Z" fill="url(#leaf)" stroke-width="2.3"/>
      <path d="M19 42Q19 76 40 85L49 90 57 86Q78 77 78 43Z" fill="url(#brass)"/>
      <path d="M27 54Q28 63 33 68" stroke="#ffeb9f" stroke-width="5"/>
      <path d="M14 42Q18 20 48 20Q76 20 82 41Q85 52 74 51Q50 46 23 51Q12 53 14 42Z" fill="url(#leather)"/>
      <path stroke="#7c3c13" stroke-width="2.8" d="M25 34 31 40 37 34M42 32 48 38 54 32M59 34 65 40 71 34"/>
      <path d="M28 29Q34 25 45 25" stroke="#ffc572"/>
    </g>`,
    paw: `<g stroke="none" fill="url(#brown)">${paw}</g>`,
    zoom: `
    <path d="M54 63 77 89Q89 92 90 77L64 54Z" fill="url(#leather)"/>
    <circle cx="38" cy="38" r="32" fill="url(#brass)"/>
    <circle cx="38" cy="38" r="25" fill="url(#aqua)"/>
    <path d="M19 34Q22 21 35 19" stroke="#fffefa" stroke-width="5"/>
    <path d="M27 39H51M39 27V51" stroke-width="6"/> `,
    back: `
    <path d="M39 14 6 45 39 76V59Q71 55 86 82Q88 35 39 32Z" fill="url(#leaf)" stroke-width="4"/>
    <path d="M18 44 33 30" stroke="#fff9bc" stroke-width="5"/>`,
    check: '<path d="M15 48 39 72 81 26" stroke="currentColor" stroke-width="16"/>',
    close: '<path d="M25 25 71 71M25 71 71 25" stroke="currentColor" stroke-width="12"/>',
    plus: '<path d="M16 48H80M48 16V80" stroke="currentColor" stroke-width="12"/>',
    water: `
    <path d="M56 43 69 28Q63 12 76 20C93 34 82 37 75 35L62 61Z" fill="url(#aqua)"/>
    <path d="M26 39C-4 20-6 55 23 60L24 54C6 49 7 36 26 48Z" fill="url(#aqua)"/>
    <path d="M21 32Q40 40 56 31L64 63Q65 74 41 75Q19 76 18 68Z" fill="url(#aqua)"/>
    <path d="M20 65Q36 73 61 61" stroke="#5e999a" stroke-width="1.8"/>
    <ellipse cx="38.5" cy="32" rx="17.5" ry="6.6" fill="#477e87" stroke-width="2.5"/>
    <path d="M22 35C21 8 57 10 56 32L51 34C51 18 26 21 27 36Z" fill="url(#aqua)" stroke-width="2.4"/>
    <path d="M74 64Q74 58 81 45Q96 64 88 70Q77 77 74 64Z" fill="url(#aqua)"/>
    <path d="M85 65Q87 62 84 58" stroke="#e7ffff" stroke-width="2"/>`,
    star: `
    <path fill="url(#gold)" d="M41 13Q48-2 55 13L64 29 83 32Q97 35 85 46L72 59 75 78Q77 92 65 86L48 77 31 86Q19 91 21 78L24 59 11 46Q0 35 13 32L32 29Z"/>
    <path d="M17 38 36 34 47 15" stroke="#fff9b9" stroke-width="5"/>`,
    key: `
    <g fill="url(#brass)" transform="rotate(39 48 48)">
      <path d="M41 41V87Q41 91 46 91H61Q65 91 65 87V80H55V73H62V65H55V41Z"/>
      <circle cx="48" cy="28" r="24" fill="url(#gold)"/>
      <path d="M32 24Q33 12 46 11" stroke="#fffebd" stroke-width="4"/>
      <g transform="translate(33 13) scale(.31)" stroke="none" fill="#a96119">${paw}</g>
    </g>`,
    hat: `
    <path fill="url(#paper)" d="M21 51C-5 43 1 11 27 16C35 0 62 1 68 16C95 8 101 43 75 51L77 78Q48 91 19 78Z"/>
    <path d="M21 63Q48 71 75 63L77 78Q48 91 19 78Z" fill="url(#red)"/>
    <path d="M36 54 31 43M60 54 65 43" stroke="#d5a779" stroke-width="3"/>`,
    berry: `
    <path fill="url(#red)" d="M47 24C10 4 3 46 23 70Q45 104 70 73C95 43 85 7 47 24Z"/>
    <path d="M45 18Q33 3 22 12L32 22Q19 23 20 34Q34 36 42 30Q40 41 47 44Q55 40 55 30Q67 37 75 32Q75 24 62 22L74 11Q62 5 52 18L53 6H45Z" fill="url(#leaf)"/>
    <path d="M27 44 28 47M40 54V57M58 49V52M69 41 68 44M54 66V69M36 67V69M68 59V61" stroke="#ffe076" stroke-width="4"/>`,
    apple: `
    <path d="M48 34Q54 18 42 9" stroke="#844516" stroke-width="7"/>
    <path fill="url(#leaf)" d="M50 25Q50 5 77 7Q75 26 50 25Z"/>
    <path fill="url(#red)" d="M48 31C5 9 1 61 26 85Q38 93 48 86Q67 96 79 72C100 24 69 18 48 31Z"/>
    <path d="M24 52Q23 40 34 40" stroke="#ffeec4" stroke-width="6"/>`,
    mushroom: `
    <path fill="url(#paper)" d="M37 43Q11 90 48 88T59 43Z"/>
    <path fill="url(#red)" d="M7 46C10 2 77-12 89 44Q94 60 48 58T7 46Z"/>
    <g fill="#fff3cf" stroke="none"><circle cx="29" cy="32" r="8"/><circle cx="63" cy="26" r="9"/><circle cx="48" cy="46" r="5"/></g>`,
    fish: `
    <path fill="url(#aqua)" d="M8 24Q22 25 30 40Q62 3 91 47Q63 92 30 56Q22 72 8 72Q18 48 8 24Z"/>
    <path fill="url(#gold)" d="M54 35Q19 32 44 58Z"/>
    <circle cx="71" cy="43" r="4" fill="#572b16"/><path d="M64 30Q52 47 64 64"/>`,
    butterfly: `
    <path fill="url(#gold)" d="M48 46C11-18-13 35 24 53C-3 81 41 98 48 63C55 98 99 81 72 53C109 35 85-18 48 46Z"/>
    <path d="M48 44Q48 21 35 19M48 44Q48 21 61 19"/><path d="M48 43V67" stroke-width="9"/>
    <g fill="#ff8757" stroke="none"><circle cx="23" cy="30" r="8"/><circle cx="73" cy="30" r="8"/><circle cx="31" cy="65" r="7"/><circle cx="65" cy="65" r="7"/></g>`,
    bottle: `
    <g transform="rotate(26 48 48)"><rect x="38" y="6" width="20" height="19" rx="3" fill="url(#leather)"/>
    <path fill="url(#aqua)" d="M36 19H60V35Q77 41 75 55V78Q75 89 63 89H33Q21 89 21 78V55Q20 41 36 35Z"/>
    <path d="M34 21H62" stroke-width="6"/><path d="M28 51H68V76H28Z" fill="url(#paper)"/><path d="M28 51L48 66L68 51"/></g>`,
    shell: `
    <path fill="url(#rose)" d="M31 81Q22 86 20 76L24 69C-2 52 1 35 14 31Q15 17 29 17Q45 0 61 15Q78 13 80 28C101 38 89 59 71 68Q82 82 65 81Q49 91 31 81Z"/>
    <path d="M15 33Q19 47 31 62M30 20Q32 39 40 59M60 18Q60 37 54 59M79 30Q74 48 63 60M25 70Q46 80 71 69" stroke="#e38274"/>
    <path d="M32 21Q41 10 49 15" stroke="#fff9da" stroke-width="4"/>`,
  }),
)

let serial = 0
export function icon(name: string) {
  const id = drawings.has(name) ? name : 'star'
  const prefix = 'acorn-paint-' + ++serial + '-'
  const fills = new Set<string>()
  const art = drawings.get(id)!.replace(/url\(#(\w+)\)/g, (_, pigment) => {
    fills.add(pigment)
    return `url(#${prefix}${pigment})`
  })
  const definitions = Array.from(fills, (pigment) => {
    const [a, b, c] = pigments[pigment]
    return `<linearGradient id="${prefix}${pigment}" x2=".25" y2="1"><stop stop-color="${a}"/><stop offset=".56" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`
  }).join('')
  return `<svg class="icon icon-${id}" aria-hidden="true" viewBox="0 0 96 96" stroke="#5b3011" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" fill="none"><defs>${definitions}</defs>${art}</svg>`
}
