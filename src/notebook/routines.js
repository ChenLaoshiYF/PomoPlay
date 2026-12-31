import { BookMarked, ChevronRight, Plus, Trash2, Copy, NotebookPen } from 'lucide'
import { routines, templateLines, templateFromRows, planLines } from '../routines.js'
import { icon, btn, esc, area, input } from './ui.js'
import { iso } from '../plan-model.js'

export function recipeBook({ book, state, host, timer, notify, navigate }) {
  const help = (s) => '<small class="help">' + s + '</small>'
  function library() {
    const day = state.day || iso()
    const fromDay = templateFromRows(book.db.rows.filter((t) => t.day === day))
    const card = (r, id, personal = false) =>
      '<div class="routineLine">' +
      btn(
        'routineUse:' + id,
        icon(BookMarked) +
          '<span><b>' +
          esc(r.title) +
          '</b><small>' +
          esc(r.story || r.steps.length + ' 项 · 自定义') +
          '</small></span>' +
          icon(ChevronRight),
        'routineUse',
      ) +
      (personal
        ? btn('routineEdit:' + id, icon(NotebookPen), 'roundBtn', '编辑「' + r.title + '」') +
          btn('routineDelete:' + id, icon(Trash2), 'roundBtn danger', '删除「' + r.title + '」')
        : '') +
      '</div>'
    const mine = book.db.routines.map((r, i) => card(r, 'p' + i, true)).join('')
    host.show(
      '计划模板',
      '<div class="pair">' +
        btn('routineNew', icon(Plus) + '新建模板', 'subtle') +
        (fromDay.length ? btn('routineDay', icon(Copy) + '用所选日创建', 'subtle') : '') +
        '</div>' +
        (mine ? '<h3>我的模板</h3>' + mine : '') +
        '<h3>常用安排</h3><div class="routineList">' +
        routines.map((r, i) => card(r, 's' + i)).join('') +
        '</div>' +
        help('选中模板后可逐行改动、检查时段，再决定是否写入日历。'),
    )
  }
  function use(key, editing = false) {
    const mine = key?.startsWith('p')
    const index = +(key?.slice(1) || 0)
    const source =
      key === 'from'
        ? { title: '我的一天', steps: templateFromRows(book.db.rows.filter((t) => t.day === state.day)) }
        : key
          ? (mine ? book.db.routines : routines)[index]
          : { title: '', steps: [] }
    if (!source) return notify('这份模板已更改，请重新选择')
    const form = host.show(
      editing ? (mine ? '编辑模板' : '创建模板') : source.title,
      (editing ? input('label', '模板名', source.title, 'text', 'required maxlength="60" autofocus') : '') +
        input(
          'day',
          editing ? '预览起始日' : '从这天开始',
          state.day || iso(),
          'date',
          'required min="1900-01-01" max="9999-12-31"',
        ) +
        area(
          'steps',
          '每行一项，+1 表示次日',
          source.steps.join('\n'),
          5,
          'required maxlength="12000" placeholder="08:30 预习 #学习 20分钟&#10;+1 复习错题 #学习 25分钟 x2"',
        ) +
        (!editing
          ? help('会跳过同日、同时间的同名事项。重叠的时段会标出，仍可保留。') +
            input(
              'copy',
              '同时另存为模板（可选）',
              '',
              'text',
              'maxlength="60" placeholder="给这份安排起个名字"',
            )
          : help(
              '仅保存模板，实际安排从使用模板时所选日期开始。可写入时间、分类、优先级、预计时长和番茄数。',
            )) +
        '<div class="quickPreview"></div>',
      (d) => {
        const { result, dupes } = planLines(d.steps, d.day, timer.s.dur[0], editing ? [] : book.db.rows)
        const title = (editing ? d.label : d.copy).trim()
        if (editing && !title) throw Error('请填写模板名')
        if (!result.length && !dupes.length) throw Error('请至少写一项计划')
        if (!result.length && !title) throw Error('这些计划已经有了，不会重复添加')
        if (mine && editing && source !== book.db.routines[index]) throw Error('模板已更新，请重新打开')
        const fields = editing ? ['routines'] : ['rows', 'queue', ...(title ? ['routines'] : [])]
        book.edit((db) => {
          if (title) {
            const next = { title, steps: templateLines(d.steps) }
            if (editing && mine) db.routines[index] = next
            else db.routines.push(next)
          }
          if (!editing) result.forEach((t) => book.add(t))
        }, fields)
        if (editing) {
          notify('已保存模板「' + title + '」')
          setTimeout(library, 0)
        } else {
          const first = result[0]
          if (first) {
            state.day = first.day
            state.query = state.tag = ''
            state.hideDone = false
            state.filter = result.every((t) => t.undated) ? 7 : 1
            state.sub[0] = 1
            state.page = 0
            setTimeout(() => {
              navigate(0, 1)
              notify(
                '已加入 ' +
                  result.length +
                  ' 项计划' +
                  (dupes.length ? '，跳过重复 ' + dupes.length + ' 项' : ''),
              )
            }, 0)
          } else notify('已保存模板，跳过重复计划 ' + dupes.length + ' 项')
        }
      },
      editing ? '保存模板' : '加入计划',
    )
    if (!form) return
    function preview() {
      const info = form.querySelector('.quickPreview')
      try {
        const { result, dupes, collisions } = planLines(
          form.elements.steps.value,
          form.elements.day.value,
          timer.s.dur[0],
          editing ? [] : book.db.rows,
        )
        info.innerHTML =
          '<b>' +
          result.length +
          ' 项' +
          (dupes.length ? ' · 重复 ' + dupes.length + ' 项' : '') +
          '</b>' +
          result
            .map((t) => {
              const c = collisions.find((o) => o.row === t)
              return (
                '<p>' +
                esc(t.title) +
                '<small>' +
                (t.undated ? '无日期' : t.day) +
                '　' +
                t.time +
                (t.end ? ' – ' + t.end : '') +
                '　' +
                t.minutes +
                ' 分钟 × ' +
                t.target +
                '</small>' +
                (c
                  ? '<small class="warning">与「' +
                    esc(c.hit.map((o) => o.title).join('、')) +
                    '」重叠</small>'
                  : '') +
                '</p>'
              )
            })
            .join('')
      } catch (err) {
        info.textContent = err.message
      }
    }
    form.elements.steps.oninput = preview
    form.elements.day.onchange = preview
    preview()
  }
  function remove(key) {
    const i = +key.slice(1),
      r = book.db.routines[i]
    if (!r) return
    host.show(
      '删除模板？',
      '<p>移除「' + esc(r.title) + '」。已加入的计划会保留。</p>',
      () => {
        if (r !== book.db.routines[i]) throw Error('模板已更新，请重新打开')
        book.edit((db) => db.routines.splice(i, 1), ['routines'])
        const undo = book.undoStack.at(-1)
        notify('模板已删除，点此撤销', () => {
          if (book.undoStack.at(-1) === undo && !host.dirty) {
            book.undo()
            if (host.open) library()
          }
        })
        setTimeout(library, 0)
      },
      '删除模板',
    )
  }
  return {
    templates: library,
    routineNew: () => use('', true),
    routineDay: () => use('from', true),
    routineUse: (k) => use(k),
    routineEdit: (k) => use(k, true),
    routineDelete: remove,
  }
}
