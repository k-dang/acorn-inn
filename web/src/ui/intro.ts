import { art, button, sheet } from './dialog'
import { icon } from './icons'

function illustration(id: 'mail' | 'outside', alt: string) {
  return `<picture>
    <source media="(orientation: portrait)" srcset="${art[id + 'tall']}">
    <img src="${art[id]}" alt="${alt}">
  </picture>`
}

function page(scene: string, content: string) {
  sheet.dataset.panel = scene
  sheet.innerHTML = `<div class="opening ${scene}">
    ${content}
    ${button(scene === 'arrival' ? 'close' : 'skip', 'Skip', 'skip')}
  </div>`
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
  sheet.querySelector<HTMLElement>('#title')!.focus({ preventScroll: true })
}

export function welcome() {
  page('welcome', `
    <h1 id="title" tabindex="-1"><span>${icon('acorn')}</span>The Little<br>Acorn Inn</h1>
    <div class="paper">
      <p>This inn used to glow with a light in every window. Will you help bring the guests back?</p>
      ${button('letter', 'Become the innkeeper')}
    </div>`)
}

export function letter() {
  page('letter', `
    ${illustration('mail', 'A sealed envelope on the innkeeper’s desk')}
    <div class="paper">
      <img class="author" src="${art.fable}" alt="">
      <h2 id="title" tabindex="-1">Dear Innkeeper,</h2>
      <p>My paws are tired, and the sun is getting low. Could I stay with you tonight?</p>
      <p>I have a story to share.</p>
      <p class="signature">Yours, Fable ${icon('paw')}</p>
      ${button('first-quest', 'Get ready for Fable')}
    </div>`)
}

export function firstQuest(start: (title: string) => void) {
  const choice = (value: string, image: string, label = value) =>
    `<label><input type="radio" name="choice" value="${value}">${image}${label}${icon('check')}</label>`
  page('first-quest', `
    <form class="paper" aria-labelledby="title">
      <div>
        <h2 id="title" tabindex="-1">What can you do now?</h2>
        <p>Do it in real life, then tap ✓ to earn an acorn and welcome Fable.</p>
      </div>
      ${choice('Drink a glass of water', icon('glass'))}
      ${choice('Water the plants', icon('water'))}
      ${choice('', icon('plus'), 'Write my own quest')}
      <input type="text" aria-label="Task name" aria-describedby="task-error" placeholder="Your real-life task" autocomplete="off" maxlength="80" hidden>
      <p id="task-error" class="error" role="alert"></p>
      <button type="submit" class="primary wide">Set my quest</button>
    </form>`)
  const form = sheet.querySelector('form')!
  const input = form.querySelector<HTMLInputElement>('[type=text]')!
  const error = form.querySelector('.error')!
  const options = form.querySelectorAll<HTMLInputElement>('[type=radio]')
  options[0].checked = true
  for (const option of options) {
    option.onchange = () => {
      input.hidden = !!option.value
      if (!input.hidden) input.focus()
    }
  }
  form.oninput = () => {
    error.textContent = ''
    input.removeAttribute('aria-invalid')
  }
  form.onsubmit = event => {
    event.preventDefault()
    const selected = form.querySelector<HTMLInputElement>(':checked')!
    const title = selected.value || input.value.trim()
    if (!title) {
      input.setAttribute('aria-invalid', 'true')
      error.textContent = 'Enter a task first.'
      input.focus()
      return
    }
    const from = (input.hidden ? selected.closest('label')! : input).getBoundingClientRect()
    start(title)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const strip = document.querySelector<HTMLElement>('#hud .quest-strip')!
    const to = strip.getBoundingClientRect()
    const x = from.left - to.left + (from.width - to.width) / 2
    const y = from.top - to.top + (from.height - to.height) / 2
    strip.animate([
      { transform: `translate(${x}px,${y}px) scale(${from.width / to.width})` },
      { transform: 'none' },
    ], { duration: 500, easing: 'cubic-bezier(.25,.75,.25,1)' })
  }
}

export function arrival() {
  page('arrival', `
    ${illustration('outside', 'Fable and his suitcase at the inn door with the keeper')}
    <div class="first-acorn">${icon('acorn')} +1 acorn</div>
    <div class="paper">
      <h2 id="title" tabindex="-1">Fable</h2>
      <p>“You kept the light on for me! Is there room for my suitcase, too?”</p>
      ${button('welcome-fable', 'Show Fable inside')}
    </div>`)
}
