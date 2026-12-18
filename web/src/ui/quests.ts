import { Save, Task, pending, nextWing, today } from '../game/progress'
import { sheet, show, text, button, list, row } from './dialog'
import { icon } from './icons'

export function meter(s: Save) {
  const next = nextWing(s)
  const heading = next ? next.name + ' · ' + s.total + ' / ' + next.at + ' tasks' : 'Every room is open'
  return `<div class="accent">${heading}</div><div class="meter"><span style="width:${next ? (100 * s.total) / next.at : 100}%"></span></div>`
}
export function makeJournal(state: Save, save: () => void, finish: (task: Task) => void) {
  const suggestions = [
    'Drink water',
    'Water the plants',
    'Stretch',
    'Fold laundry',
    'Go for a walk',
    'Read a page',
    'Call a friend',
  ]
  function open(editing?: Task) {
    const active = pending(state.tasks)
    const done = state.tasks.filter((t) => t.done === today())
    const unused = suggestions
      .filter((title) => !state.tasks.some((t) => t.title.toLowerCase() === title.toLowerCase()))
      .slice(0, 3)
    const form = `<form>
      <div class="new-task">
        <input name="task" aria-label="Task name" type="text" autocomplete="off" maxlength="80" placeholder="Add a real-life task" required value="${text(editing?.title ?? '')}">
        <button type="submit" class="primary">${editing ? 'Save' : 'Add'}</button>
      </div>
      <label><input type="checkbox" name="repeat" ${editing?.daily ? 'checked' : ''}>Repeat daily</label>
      <p class="error" role="alert"></p>
    </form>`
    const taskRow = (t: Task) => {
      const i = state.tasks.indexOf(t)
      const title = text(t.title)
      const note = t.note ? '<br><small>✦ ' + text(t.note) + '</small>' : ''
      return `<div class="card task">
        ${t.done === today() ? icon('check') : `<button class="tick" data-finish="${i}" aria-label="Complete ${title}">${icon('check')}</button>`}
        <button class="label" data-edit="${i}">${title}${note}${t.daily ? '<br><small>Daily</small>' : ''}</button>
        <button class="edit" data-edit="${i}">Edit</button>
      </div>`
    }
    if (editing) {
      show(
        'edit',
        'Quest book',
        'Edit task',
        form +
          row(
            ...(active.includes(editing) && active[0] !== editing
              ? [button('first', 'Make current', 'primary')]
              : []),
            button('delete', 'Remove', 'secondary danger'),
          ) +
          button('quests', 'Back to quests', 'secondary wide'),
      )
      const pin = sheet.querySelector<HTMLButtonElement>('[data-do=first]')
      if (pin)
        pin.onclick = () => {
          state.tasks.splice(state.tasks.indexOf(editing), 1)
          state.tasks.unshift(editing)
          save()
          open()
        }
      sheet.querySelector<HTMLButtonElement>('[data-do=delete]')!.onclick = () => {
        show(
          'remove',
          'Quest book',
          'Remove this task?',
          `<p>${text(editing.title)}</p>` +
            row(button('quests', 'Keep', 'secondary'), button('remove', 'Remove', 'primary')),
        )
        sheet.querySelector<HTMLButtonElement>('[data-do=remove]')!.onclick = () => {
          state.tasks.splice(state.tasks.indexOf(editing), 1)
          save()
          open()
        }
      }
    } else {
      show(
        'quests',
        'Quest book · ' + active.length + ' left',
        'Your day',
        meter(state) +
          '<p class="small">Each task earns one acorn. Spending never slows the next opening.</p>' +
          form +
          `<div class="suggestions">${unused.map((title) => `<button data-example="${title}">+ ${title}</button>`).join('')}</div>` +
          (active.length
            ? list(active.map(taskRow))
            : '<p class="small">Your list is clear. Enjoy the grounds.</p>') +
          (done.length ? '<div class="line"></div>Done for today' + list(done.map(taskRow)) : '') +
          button('close', 'Close quest book', 'secondary wide'),
      )
    }
    const input = sheet.querySelector<HTMLInputElement>('[name=task]')!
    const repeat = sheet.querySelector<HTMLInputElement>('[name=repeat]')!
    function add() {
      const title = input.value.trim()
      const same = state.tasks.some((t) => t !== editing && t.title.toLowerCase() === title.toLowerCase())
      if (!title || same) {
        sheet.querySelector('.error')!.textContent = same
          ? 'That task is already in the book.'
          : 'Enter a task first.'
        return
      }
      if (editing) {
        editing.title = title
        editing.daily = repeat.checked
        if (!editing.daily && editing.done === today()) state.tasks.splice(state.tasks.indexOf(editing), 1)
        else if (!editing.daily) delete editing.done
      } else state.tasks.push({ title, daily: repeat.checked })
      save()
      open()
      const cards = sheet.querySelectorAll('.task')
      if (!editing) cards[pending(state.tasks).length - 1]?.scrollIntoView({ block: 'nearest' })
    }
    sheet.querySelector('form')!.onsubmit = (e) => {
      e.preventDefault()
      add()
    }
    sheet.querySelectorAll<HTMLButtonElement>('[data-example]').forEach(
      (b) =>
        (b.onclick = () => {
          input.value = b.dataset.example!
          add()
        }),
    )
    sheet
      .querySelectorAll<HTMLButtonElement>('[data-finish]')
      .forEach((b) => (b.onclick = () => finish(state.tasks[+b.dataset.finish!])))
    sheet
      .querySelectorAll<HTMLButtonElement>('[data-edit]')
      .forEach((b) => (b.onclick = () => open(state.tasks[+b.dataset.edit!])))
  }
  return open
}
