import { Save, Task, pending, nextMilestone, today } from '../game/progress'
import { sheet, show, text, button, list, row } from './dialog'
import { icon } from './icons'
import { trailCard } from './meadow'
import { meadowRestored, meadowStep, meadowOpens } from '../game/meadow'

export function meter(s: Save, track?: { name: string; at: number }[]) {
  const next = nextMilestone(s, track) ?? (!track && s.total >= meadowOpens ? meadowStep(s) : undefined)
  let heading = !track && meadowRestored(s) ? 'Strawberry Meadow restored' : 'Every room is open'
  if (next) {
    const count = s.total + ' / ' + next.at + (next.at === 1 ? ' task' : ' tasks')
    heading = next.name + ' · ' + (s.total >= next.at ? 'Ready' : count)
  }
  const percent = next ? Math.min(100, (100 * s.total) / next.at) : 100
  return `<div class="accent">${heading}</div><div class="meter"><span style="width:${percent}%"></span></div>`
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
  function open(editing?: Task, focusSelector?: string) {
    const active = pending(state.tasks)
    const done = state.tasks.filter((t) => t.done === today())
    const returnToList = () => {
      let target = editing ?? state.tasks.at(-1)
      if (editing && !state.tasks.includes(editing)) {
        const rows = [...active, ...done]
        const index = rows.indexOf(editing)
        target = rows[index + 1] ?? rows[index - 1]
      }
      open(undefined, target ? `[data-edit="${state.tasks.indexOf(target)}"]` : '#task-name')
    }
    const unused = suggestions
      .filter((title) => !state.tasks.some((t) => t.title.toLowerCase() === title.toLowerCase()))
      .slice(0, 3)
    const form = `<form>
      <label for="task-name">Task name</label>
      <div class="new-task">
        <input id="task-name" name="task" type="text" autocomplete="off" maxlength="80" placeholder="Add a real-life task" required value="${text(editing?.title ?? '')}">
        <button type="submit" class="primary">${editing ? 'Save' : 'Add'}</button>
      </div>
      <label><input type="checkbox" name="repeat" ${editing?.daily ? 'checked' : ''}>Repeat daily</label>
      <p id="task-error" class="error" role="alert"></p>
    </form>`
    const taskRow = (t: Task) => {
      const i = state.tasks.indexOf(t)
      const title = text(t.title)
      return `<div class="card task">
        ${t.done === today() ? icon('check') : `<button class="tick" data-finish="${i}" aria-label="Complete ${title}">${icon('check')}</button>`}
        <button class="label" data-edit="${i}" aria-label="Edit ${title}"${t.daily ? ` aria-describedby="daily-${i}"` : ''}>
          <span>${title}${t.daily ? `<br><small id="daily-${i}">Daily</small>` : ''}</span>
          <span class="edit">Edit</span>
        </button>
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
          '<button class="secondary wide" data-return>Back to quests</button>',
        '#task-name',
      )
      sheet.querySelector<HTMLButtonElement>('[data-return]')!.onclick = returnToList
      const pin = sheet.querySelector<HTMLButtonElement>('[data-do=first]')
      if (pin)
        pin.onclick = () => {
          state.tasks.splice(state.tasks.indexOf(editing), 1)
          state.tasks.unshift(editing)
          save()
          returnToList()
        }
      sheet.querySelector<HTMLButtonElement>('[data-do=delete]')!.onclick = () => {
        show(
          'remove',
          'Quest book',
          'Remove this task?',
          `<p>${text(editing.title)}</p>` +
            row('<button class="secondary" data-return>Keep</button>', button('remove', 'Remove', 'primary')),
        )
        sheet.querySelector<HTMLButtonElement>('[data-return]')!.onclick = returnToList
        sheet.querySelector<HTMLButtonElement>('[data-do=remove]')!.onclick = () => {
          state.tasks.splice(state.tasks.indexOf(editing), 1)
          save()
          returnToList()
        }
      }
    } else {
      show(
        'quests',
        'Quest book · ' + active.length + ' left',
        'Your day',
        meter(state) +
          '<p class="small">Each task earns one acorn. Spending never slows the next opening.</p>' +
          trailCard(state) +
          form +
          `<div class="suggestions">${unused.map((title) => `<button data-example="${title}">+ ${title}</button>`).join('')}</div>` +
          (active.length
            ? list(active.map(taskRow))
            : '<p class="small">Your list is clear. Enjoy the grounds.</p>') +
          (done.length ? '<div class="line"></div>Done for today' + list(done.map(taskRow)) : '') +
          button('close', 'Close quest book', 'secondary wide'),
        focusSelector,
      )
    }
    const input = sheet.querySelector<HTMLInputElement>('[name=task]')!
    const repeat = sheet.querySelector<HTMLInputElement>('[name=repeat]')!
    function add() {
      const title = input.value.trim()
      const same = state.tasks.some((t) => t !== editing && t.title.toLowerCase() === title.toLowerCase())
      if (!title || same) {
        input.setAttribute('aria-invalid', 'true')
        input.setAttribute('aria-describedby', 'task-error')
        sheet.querySelector('.error')!.textContent = same
          ? 'That task is already in the book.'
          : 'Enter a task first.'
        input.focus()
        return
      }
      if (editing) {
        editing.title = title
        editing.daily = repeat.checked
        if (!editing.daily && editing.done === today()) state.tasks.splice(state.tasks.indexOf(editing), 1)
        else if (!editing.daily) delete editing.done
      } else state.tasks.push({ title, daily: repeat.checked })
      save()
      returnToList()
    }
    input.oninput = () => {
      input.removeAttribute('aria-invalid')
      input.removeAttribute('aria-describedby')
      sheet.querySelector('.error')!.textContent = ''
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
