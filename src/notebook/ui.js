import { createElement, Check, X, ArrowLeft, MoreHorizontal } from 'lucide'
import { bind } from '../actions.js'
export const icon = (i) => createElement(i).outerHTML
export const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const btn = (action, label, cls = '', tip = '', attr = '') =>
  `<button type="button" data-do="${esc(action)}" data-cmd="book:${esc(action)}" class="${cls}" ${tip ? 'title="' + esc(tip) + '" aria-label="' + esc(tip) + '"' : ''} ${attr}>${label}</button>`
export const chip = (action, label, on) =>
  btn(action, label, on ? 'selected' : '', '', 'aria-pressed="' + !!on + '"')
export const list = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
export const quad = ['重要且紧急', '重要不紧急', '紧急不重要', '不重要不紧急']
export const kindNames = { task: '任务', goal: '目标', habit: '习惯', note: '手记', count: '倒数日' }
export const options = (values, current) =>
  values
    .map((v) => {
      const [id, label] = Array.isArray(v) ? v : [v, v]
      return `<option value="${esc(id)}" ${String(current) === String(id) ? 'selected' : ''}>${esc(label || '无')}</option>`
    })
    .join('')
export const select = (k, label, values, current) =>
  `<label>${label}<select name="${k}">${options(values, current)}</select></label>`
export const input = (k, label, value = '', type = 'text', extra = '') =>
  `<label>${label}<input type="${type}" name="${k}" value="${esc(value)}" ${extra}></label>`
export const check = (k, label, on) =>
  `<label class="switchRow"><input type="checkbox" name="${k}" ${on ? 'checked' : ''}><span>${esc(label)}</span></label>`
export const area = (k, label, value, rows = 3, extra = '') =>
  `<label>${label}<textarea name="${k}" rows="${rows}" ${extra}>${esc(value)}</textarea></label>`
export function download(filename, text, mime = 'text/plain;charset=utf-8') {
  const images = mime === 'image/png'
  const payload = images ? text.split(',')[1] : text
  if (window.webkit?.messageHandlers?.pomoSave) {
    window.webkit.messageHandlers.pomoSave.postMessage({ filename, text: payload })
    return
  }
  if (window.chrome?.webview?.postMessage && window.PomoWindows) {
    window.chrome.webview.postMessage('pomo-save:' + filename + '\n' + payload)
    return
  }
  if (window.SoftideTouch?.document) {
    window.SoftideTouch.document(filename, payload)
    return
  }
  const a = document.createElement('a')
  const url = images ? text : URL.createObjectURL(new Blob([text], { type: mime }))
  a.href = url
  a.download = filename
  document.body.append(a)
  a.click()
  a.remove()
  if (!images) setTimeout(() => URL.revokeObjectURL(url), 30000)
}
export function sheetHost({ changed, notify }) {
  const layer = document.createElement('div')
  layer.id = 'sheetHost'
  layer.className = 'psheet'
  layer.hidden = true
  document.body.append(layer)
  let oldFocus,
    save,
    current,
    dirty = false,
    intercept
  const app = document.getElementById('app')
  function dismiss(force = false) {
    if (layer.hidden) return true
    if (!force && dirty) {
      const existing = layer.querySelector('.discard')
      if (existing) {
        existing.querySelector('button').focus()
        return false
      }
      const block = document.createElement('div')
      block.className = 'discard'
      block.innerHTML =
        '<span>离开会丢掉未保存的修改。</span><button type="button">继续编辑</button><button type="button">放弃修改</button>'
      current.before(block)
      bind(block.children[1], () => {
        block.remove()
        current.querySelector('input,textarea,button')?.focus()
      })
      bind(block.children[2], () => dismiss(true))
      block.children[1].focus()
      return false
    }
    if (intercept) intercept()
    intercept = null
    dirty = false
    layer.hidden = true
    layer.replaceChildren()
    app.inert = false
    const stale = current?.dataset.stale
    current = null
    if (stale) changed()
    if (oldFocus?.isConnected) oldFocus.focus({ preventScroll: true })
    return true
  }
  function show(title, body, submit, ok = '保存', opts = {}) {
    const replace = !layer.hidden
    if (replace && !opts.replace && !dismiss()) return null
    if (!replace) oldFocus = document.activeElement
    app.inert = true
    layer.hidden = false
    dirty = false
    intercept = opts.cleanup
    layer.innerHTML = `<form role="dialog" aria-modal="true" aria-labelledby="sheetTitle" class="${opts.cls || ''}">
    <div class="sheetTop"><h2 id="sheetTitle">${esc(title)}</h2>${btn('cancel', icon(X), '', '关闭')}</div>
    <div class="fields">${body}</div><div class="formError" role="alert" hidden></div>
    ${submit ? `<div class="foot">${btn('cancel', '取消')}<button class="selected" type="submit">${esc(ok)}</button></div>` : ''}
    </form>`
    const form = (current = layer.querySelector('form'))
    form.oninput = () => {
      if (submit && !opts.transient) dirty = true
    }
    form.onsubmit = async (e) => {
      e.preventDefault()
      if (!submit || form.dataset.busy || form.dataset.stale) return
      form.dataset.busy = '1'
      const info = form.querySelector('.formError')
      info.hidden = true
      try {
        const r = await submit(Object.fromEntries(new FormData(form)), form)
        if (r === false || current !== form) return
        dismiss(true)
        changed()
      } catch (err) {
        info.textContent = err.message || '无法保存，请检查输入'
        info.hidden = false
      } finally {
        delete form.dataset.busy
      }
    }
    const target = form.querySelector('[autofocus]') || form.querySelector('.sheetTop button')
    target.focus({ preventScroll: true })
    return form
  }
  layer.addEventListener('click', (e) => {
    if (e.target === layer) dismiss()
  })
  layer.onkeydown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      dismiss()
    }
    if (e.key !== 'Tab') return
    const list = Array.from(layer.querySelectorAll('button,input,textarea,select,summary,a[href]')).filter(
      (n) => n.getClientRects().length && !n.disabled,
    )
    const index = list.indexOf(document.activeElement)
    if ((e.shiftKey && index <= 0) || (!e.shiftKey && index === list.length - 1)) {
      e.preventDefault()
      list[e.shiftKey ? list.length - 1 : 0]?.focus()
    }
  }
  function changedElsewhere() {
    if (!current) return
    if (!dirty) {
      dismiss(true)
      notify('另一窗口已修改计划，已同步最新内容')
      return
    }
    if (current.dataset.stale) return
    const form = current
    form.dataset.stale = '1'
    const err = form.querySelector('.formError')
    err.hidden = false
    err.textContent = '另一窗口已修改计划。已保留你填写的内容，请复制后关闭并重新打开。'
    for (const b of form.querySelectorAll('button:not([data-do=cancel])')) b.disabled = true
    const draft = document.createElement('button')
    draft.type = 'button'
    draft.className = 'subtle'
    draft.textContent = '整理为可复制的文字'
    const showDraft = () => {
      // Read the current text when requested. Never send it to a clipboard,
      // the network, a log or persistent storage without a user action.
      const text = [...form.elements]
        .filter((el) => el.name && el.type !== 'file' && el.type !== 'checkbox' && !el.disabled)
        .map((el) => (el.tagName === 'SELECT' ? el.selectedOptions[0]?.textContent : el.value))
        .filter(Boolean)
        .join('\n')
      let box = err.querySelector('textarea')
      if (!box) {
        box = document.createElement('textarea')
        box.readOnly = true
        box.setAttribute('aria-label', '待复制的文字')
        err.append(box)
      }
      box.value = text
      box.focus()
      box.select()
    }
    bind(draft, showDraft)
    form.querySelector('.foot')?.prepend(draft)
  }
  return {
    show,
    dismiss,
    changedElsewhere,
    get form() {
      return current
    },
    get open() {
      return !layer.hidden
    },
    get dirty() {
      return dirty
    },
    clear() {
      dirty = false
    },
  }
}
