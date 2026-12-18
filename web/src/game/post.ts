import { Save } from './progress'
import { button, show, sheet, row, text } from '../ui/dialog'
import { icon } from '../ui/icons'

const signature = 'The Little Acorn Inn ✦'
const input = (selector: string) => sheet.querySelector<HTMLInputElement>(selector)!
const web = () => location.protocol === 'https:' || location.protocol === 'http:'

export function makePost(state: Save, save: () => void) {
  function preview(task: string, note: string) {
    task = task.trim()
    note = note.trim()
    if (!task || task.length > 80 || note.length > 240 || task.includes('\n')) {
      show(
        'invalid',
        'Acorn post',
        'Can’t read this postcard',
        '<p>Paste a postcard with a task of up to 80 characters and a note of up to 240.</p>' +
          button('receive', 'Try again'),
      )
      return
    }
    const exists = state.tasks.some((t) => t.title.toLowerCase() === task.toLowerCase())
    show(
      'receive',
      'A quest for you',
      'A little request',
      `<div class="post"><div>${icon('mail')}</div><strong>${text(task)}</strong><p class="lettering">${text(note)}</p></div>` +
        (exists
          ? '<p>That task is already in your book.</p>' + button('quests', 'See quests')
          : row(button('close', 'No thanks', 'secondary'), button('accept', 'Add to quests', 'primary'))),
    )
    const add = sheet.querySelector<HTMLButtonElement>('[data-do=accept]')
    if (add)
      add.onclick = () => {
        state.tasks.push(note ? { title: task, daily: false, note } : { title: task, daily: false })
        save()
        show(
          'received',
          'Acorn post',
          'Quest added',
          '<p>It’s in your quest book for whenever you’re ready.</p>' + button('quests', 'See quests'),
        )
      }
  }
  function receive() {
    show(
      'paste',
      'Acorn post',
      'Open a postcard',
      '<form><textarea name="post" rows="5" required maxlength="4096" aria-label="Postcard" placeholder="Paste the postcard here"></textarea>' +
        '<button class="primary wide">Preview quest</button></form>' +
        button('mail', 'Back to letters', 'secondary wide'),
    )
    sheet.querySelector('form')!.onsubmit = (e) => {
      e.preventDefault()
      const value = input('textarea').value.trim()
      if (value.startsWith('https://') || value.startsWith('http://')) {
        try {
          const hash = new URL(value).hash
          if (hash.startsWith('#quest=')) return readLink(hash)
        } catch {}
        return preview('', '')
      }
      const lines = value.split('\n')
      if (lines[0] === signature) lines.shift()
      preview(lines.shift() ?? '', lines.join('\n'))
    }
  }
  function write() {
    show(
      'post',
      'Acorn post',
      'Make a postcard',
      '<p>Suggest a real-life task. The other keeper can read your note and decide whether to add it.</p>' +
        '<form><input name="request" required maxlength="80" aria-label="Suggested task" placeholder="Take a lunch break">' +
        '<textarea name="note" rows="3" maxlength="240" aria-label="Personal note" placeholder="A little note (optional)"></textarea>' +
        '<button class="primary wide">Create postcard</button></form>' +
        button('mail', 'Back to letters', 'secondary wide'),
    )
    sheet.querySelector('form')!.onsubmit = (e) => {
      e.preventDefault()
      const task = input('[name=request]').value.trim(),
        note = input('[name=note]').value.trim()
      if (!task) {
        input('[name=request]').focus()
        return
      }
      const output = web()
        ? location.href.split('#')[0] + '#' + new URLSearchParams({ quest: task, note })
        : [signature, task, note].join('\n').trim()
      const help = web()
        ? 'Anyone with the link can read it. Open it in the browser where you play.'
        : 'Send this text to the other keeper. They can paste it in Mail under Open a postcard.'
      show(
        'share',
        'Acorn post',
        'Ready to share',
        '<p>' +
          help +
          '</p><textarea rows="4" aria-label="Postcard to send" readonly>' +
          text(output) +
          '</textarea>' +
          button('copy', web() ? 'Copy link' : 'Copy postcard') +
          button('mail', 'Back to letters', 'secondary wide'),
      )
      const copy = sheet.querySelector<HTMLButtonElement>('[data-do=copy]')!
      copy.onclick = async () => {
        const target = input('textarea')
        target.select()
        try {
          await navigator.clipboard.writeText(output)
          copy.textContent = 'Copied'
        } catch {
          copy.textContent = 'Select and copy the text above'
        }
      }
    }
  }
  function readLink(hash: string) {
    const params = new URLSearchParams(hash.slice(1))
    preview(params.get('quest') ?? '', params.get('note') ?? '')
  }
  function checkLink() {
    if (!location.hash.startsWith('#quest=')) return
    readLink(location.hash)
    history.replaceState(null, '', location.pathname + location.search)
  }
  if (web()) {
    checkLink()
    window.addEventListener('hashchange', checkLink)
  }
  return { write, receive }
}
