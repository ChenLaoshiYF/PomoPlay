import { makeCode, readCode } from '../ambience/code.js'
import { normalize, decodeSnapshot } from '../workbook.js'
import { themeAt } from '../skins.js'
import { iso } from '../plan-model.js'
import { download } from './ui.js'
import { bind } from '../actions.js'

// Only known toy IDs, recipe-independent variants and PP3 mixes can travel.
// Camera grants, device calibration, alarms, sound playback, personal photos
// used as backdrops and local binary clay snapshots stay on the device.
function library(prefs, toys) {
  const ids = new Set(toys.map((t) => t.id))
  const faves = prefs.faves.filter((id) => ids.has(id))
  const types = Object.fromEntries(
    toys.filter((t) => Number.isInteger(prefs.types[t.id])).map((t) => [t.id, prefs.types[t.id]]),
  )
  const combos = (prefs.combos || []).map((m) => ({
    name: m.name,
    code: makeCode({ ...m, visual: m.visual || { dim: 0, blur: 0, weather: true } }),
  }))
  return { faves, types, combos }
}
function validate(v, toys) {
  if (v == null) return
  const fail = () => {
    throw Error('玩具或声音搭配有误，请重新选择备份')
  }
  if (
    !Array.isArray(v.faves) ||
    !v.types ||
    typeof v.types !== 'object' ||
    Array.isArray(v.types) ||
    !Array.isArray(v.combos) ||
    v.combos.length > 30 ||
    !v.faves.every((x) => typeof x === 'string')
  )
    fail()
  const faves = [...new Set(v.faves.filter((id) => toys.some((t) => t.id === id)))]
  const types = {}
  for (const t of toys)
    if (Number.isInteger(v.types[t.id]) && v.types[t.id] >= 0 && v.types[t.id] < (t.variants?.length || 1))
      types[t.id] = v.types[t.id]
  const combos = v.combos.map((m) => {
    if (typeof m?.name !== 'string' || m.name.length > 48 || typeof m.code !== 'string') fail()
    const clean = readCode(m.code, 'local')
    if (!clean) fail()
    return { ...clean, name: m.name }
  })
  return { faves, types, combos }
}
const overview = (db) => {
  const rows = db.rows.filter((t) => !t.trash)
  return [
    rows.filter((t) => t.kind === 'task').length,
    rows.filter((t) => t.kind === 'note').length,
    db.focus.length,
    db.breaks.length,
    themeAt(db.skin).name,
  ]
}
const saveAs = (text) => download('PomoPlay-' + iso() + '.json', text, 'application/json')
export function archive({ book, prefs, toys, notify, host, applyLibrary }) {
  let previous = ''
  function serialize() {
    const text = book.export()
    if (book.blocked) return text
    return JSON.stringify({ ...JSON.parse(text), library: library(prefs, toys) })
  }
  function inspect(text) {
    if (text.length > 12000000) throw Error('备份文件超过 12 MB')
    const data = JSON.parse(text)
    const { db } = data?.schema === 2 ? decodeSnapshot(text, Date.now()) : { db: normalize(data) }
    return { values: overview(db), lib: validate(data.library, toys) }
  }
  function wire(f) {
    const { file, backup, restore, withLibrary } = f.elements
    const box = f.querySelector('.backupDiff'),
      apply = f.querySelector('.foot [type=submit]')
    const stamp = overview(book.db)
    function preview() {
      restore.checked = false
      restore.disabled = true
      withLibrary.checked = false
      withLibrary.closest('label').hidden = true
      apply.textContent = '完成'
      try {
        const { values, lib } = inspect(backup.value)
        const labels = ['任务', '手记', '专注', '小憩', '皮肤']
        const lines = labels.map(
          (v, i) => v + ' ' + (stamp[i] === values[i] ? stamp[i] : stamp[i] + ' → ' + values[i]),
        )
        box.textContent =
          '本机 → 备份\n' +
          lines.join('　') +
          (lib ? '\n' + lib.faves.length + ' 款收藏玩具　' + lib.combos.length + ' 组自存搭配' : '')
        box.classList.remove('failed')
        withLibrary.closest('label').hidden = !lib
        withLibrary.checked = !!lib
        restore.disabled = false
      } catch (err) {
        box.classList.add('failed')
        box.textContent = !backup.value.trim()
          ? '选择本机文件或粘贴备份内容。'
          : '备份未通过检查，本机记录不会更改。'
      }
    }
    const undo = f.querySelector('#previousBackup')
    if (previous) {
      undo.hidden = false
      bind(undo, () => {
        backup.value = previous
        file.value = ''
        preview()
        backup.focus()
        notify('已载入替换前的快照，勾选后可恢复')
      })
    }
    backup.oninput = () => {
      file.value = ''
      preview()
    }
    restore.onchange = () => {
      apply.textContent = restore.checked ? '确认替换' : '完成'
    }
    file.onchange = async () => {
      const next = file.files[0]
      if (!next) return
      backup.value = ''
      preview()
      if (next.size > 12e6) return notify('备份文件超过 12 MB')
      try {
        const text = await next.text()
        if (host.form !== f || file.files[0] !== next || backup.value) return
        backup.value = text
        preview()
        if (!restore.disabled) notify('已载入，请核对数量后再恢复')
      } catch {
        if (host.form === f) notify('读取备份失败，请重新选择文件')
      }
    }
    preview()
  }
  function recover(d) {
    const { lib } = inspect(d.backup)
    const original = serialize()
    book.restore(d.backup)
    previous = original
    if (d.withLibrary && lib) applyLibrary(lib)
  }
  return { wire, serialize, recover, download: () => saveAs(serialize()) }
}
