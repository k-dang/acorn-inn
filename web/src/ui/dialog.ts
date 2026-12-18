import { keepFocus } from '@ui-sdk/core'
import { icon } from './icons'

export const sheet = document.querySelector<HTMLDialogElement>('#sheet')!
export const art: Record<string, string> = JSON.parse(document.querySelector('#resources')!.textContent!)
export const portrait = (id: string) => art['hat-' + (id || 'keeper')]
export const photo = (id: string, alt: string) => `<img class="hero" src="${art[id]}" alt="${alt}">`
export const text = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
export const button = (doWhat: string, label: string, style = 'primary wide') =>
  `<button class="${style}" data-do="${doWhat}">${label}</button>`
export const row = (...items: string[]) => '<div class="row">' + items.join('') + '</div>'
export const list = (items: string[]) => '<div class="list">' + items.join('') + '</div>'
export function card(action: string, image: string, title: string, detail: string) {
  return button(
    action,
    `${image}<span><strong>${title}</strong><small>${detail}</small></span><b>›</b>`,
    'card',
  )
}
export function show(key: string, tag: string, title: string, html: string, focusSelector?: string) {
  const previousAction = sheet.open && sheet.dataset.panel === key
    ? document.activeElement?.getAttribute('data-do')
    : null
  sheet.dataset.panel = key
  sheet.innerHTML = `<button class="close" aria-label="Close" data-do="close">${icon('close')}</button>
    <div class="eyebrow">${tag}</div><h2 id="title" tabindex="-1">${title}</h2>${html}`
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
  const selector = focusSelector ?? (previousAction && `[data-do="${CSS.escape(previousAction)}"]`)
  const target = selector && sheet.querySelector<HTMLElement>(selector)
  if (target) keepFocus(() => (sheet.open && target.isConnected ? target : undefined))
  else sheet.querySelector<HTMLElement>('#title')!.focus({ preventScroll: true })
}
sheet.addEventListener('click', (e) => {
  const rect = sheet.getBoundingClientRect()
  if (
    e.target === sheet &&
    (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
  )
    sheet.close()
})
