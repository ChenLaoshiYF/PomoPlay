import topics from './topics.json'
import { bind } from '../actions.js'
import { createElement, ArrowLeft, ArrowRight, BookOpen, ChevronRight, Search } from 'lucide'
import css from './style.css'

const icon = (symbol) => createElement(symbol).outerHTML
const text = topics.map((t) =>
  [t.group, t.title, t.route, t.tags, t.hint, ...t.steps].join(' ').toLowerCase(),
)
const $ = (id) => document.getElementById(id)
export function installHelp() {
  document.head.appendChild(document.createElement('style')).textContent = css
}
export function helpButton() {
  return (
    '<button id="helpSettings" class="quiet"><span>' +
    icon(BookOpen) +
    '玩法与按钮</span><small>搜索 ' +
    topics.length +
    ' 条用法</small></button>'
  )
}
// Help strings are static product copy. Never put the search term or the
// user's tasks into markup or send them to the online illustration viewer.
export function showHelp({ dialog, close, back, go, website, initial }) {
  dialog('玩法与按钮', '<div id="helpDesk"></div>')
  const owner = $('helpDesk')
  let selected = -1,
    query = '',
    scroll = 0
  function leave() {
    close()
    back?.()
    return true
  }
  function previous() {
    if (selected < 0 && query) {
      query = ''
      list()
      $('panel').scrollTop = 0
      $('helpQuery').focus({ preventScroll: true })
      return true
    }
    if (selected < 0) return leave()
    const from = selected
    selected = -1
    list()
    $('panel').scrollTop = scroll
    $('helpTopic' + from)?.focus({ preventScroll: true })
    return true
  }
  function list() {
    owner.innerHTML = `<label id="helpFind">${icon(Search)}<input type="search" id="helpQuery" aria-label="搜索玩法和按钮" placeholder="搜短休、裹壳、换鞋…" autocomplete="off"></label>
      <div class="helpHeading"><button id="helpBack">${icon(ArrowLeft)}${back ? '返回设置' : '回到应用'}</button><small id="helpCount" role="status"></small></div>
      <div id="helpResults"></div>`
    bind($('helpBack'), leave)
    const field = $('helpQuery')
    field.value = query
    function filter() {
      query = field.value
      const words = query.trim().toLowerCase().split(/\s+/)
      const matches = topics.map((_, i) => i).filter((i) => words.every((w) => text[i].includes(w)))
      $('helpCount').textContent = matches.length + ' 条用法'
      $('helpResults').innerHTML =
        matches
          .map(
            (i) => `<button class="helpTopic" id="helpTopic${i}">
        <span>${topics[i].group}</span><strong>${topics[i].title}</strong>${icon(ChevronRight)}</button>`,
          )
          .join('') ||
        '<p>没有匹配的用法，换个关键词试试。</p><button class="quiet" id="clearHelp">查看全部</button>'
      for (const i of matches) bind($('helpTopic' + i), () => detail(i))
      bind($('clearHelp'), () => {
        field.value = ''
        filter()
        field.focus()
      })
    }
    field.oninput = filter
    field.onkeydown = (e) => {
      if (e.isComposing) return
      if (e.key === 'Enter') {
        e.preventDefault()
        $('helpResults').querySelector('button.helpTopic')?.click()
      } else if (e.key === 'Escape' && field.value) {
        e.preventDefault()
        e.stopPropagation()
        field.value = ''
        filter()
      }
    }
    filter()
  }
  function detail(i) {
    scroll = $('panel').scrollTop
    selected = i
    const t = topics[i]
    owner.innerHTML = `<div class="helpHeading"><button id="helpBack">${icon(ArrowLeft)}目录</button><small>${t.group} · ${i + 1} / ${topics.length}</small></div>
      <div class="helpBody"><h3>${t.title}</h3><p class="helpRoute">${t.route}</p>
      <ol>${t.steps.map((s) => '<li>' + s + '</li>').join('')}</ol><p class="helpHint">${t.hint}</p></div>
      <button class="primary" id="helpGo">${t.button}${icon(ArrowRight)}</button>
      <a href="${website}guide/#${i + 1}" class="helpOnline" target="_blank" rel="noopener" id="helpOnline">查看本节官网图解 ↗</a>`
    $('panel').scrollTop = 0
    bind($('helpBack'), previous)
    bind($('helpGo'), () => {
      close()
      return go(t.command)
    })
    $('helpOnline').addEventListener('click', (e) => {
      if (window.SoftideTouch?.guide) {
        e.preventDefault()
        window.SoftideTouch.guide(i + 1)
      }
    })
    $('helpBack').focus({ preventScroll: true })
  }
  const start = POMO_STREAM && initial ? topics.findIndex((t) => t.command === initial) : -1
  if (start < 0) list()
  else detail(start)
  $('panel').scrollTop = 0
  return previous
}
