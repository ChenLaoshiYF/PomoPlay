import { bind } from './actions.js'

// A dedicated marker is added by tools/site.mjs. Standalone HTML and native
// applications never register a worker or request any of these URLs.
export const hosted = !!document.querySelector('meta[name="pomo-web"]')
export function installWeb({ planner, desk, view }) {
  if (!hosted) return { settings: '', attach() {} }
  const $ = (id) => document.getElementById(id)
  const standalone = matchMedia('(display-mode: standalone)')
  let offer = null,
    reg = null,
    cache = false,
    message = '',
    checking = false
  const update = () => {
    if (!$('webCache')) return
    const installed = standalone.matches || navigator.standalone
    $('webCache').textContent =
      message ||
      (reg?.waiting
        ? '更新已备好。关闭所有网页版窗口后，重新打开即可。'
        : cache
          ? POMO_STREAM
            ? webMediaStatus()
            : '已缓存此版本，可离线打开。清除站点数据会同时移除本机记录。'
          : '正在准备离线使用…')
    if (POMO_STREAM) displayWebMedia(reg, cache)
    $('webInstall').hidden = !offer || installed
    $('webCheck').hidden = !reg
    $('webCheck').disabled = checking
    $('webGuide').hidden = installed || !!offer
  }
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    offer = e
    update()
  })
  window.addEventListener('appinstalled', () => {
    offer = null
    update()
  })
  standalone.addEventListener?.('change', update)
  async function prepare() {
    try {
      reg = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' })
      if (POMO_STREAM) connectWebMedia(update)
      const waiting = () => {
        const w = reg.installing
        if (!w) return
        const changed = () => {
          if (w.state === 'installed' || w.state === 'activated') {
            cache = true
            message = ''
          }
          if (w.state === 'redundant') message = '离线版本准备失败，请联网后重试。'
          update()
        }
        w.addEventListener('statechange', changed)
        changed()
      }
      reg.addEventListener('updatefound', waiting)
      waiting()
      if (reg.active) cache = true
      update()
      await navigator.serviceWorker.ready
      message = ''
      cache = true
    } catch {
      message = '当前浏览器未启用离线缓存，仍可下载独立版。'
    }
    update()
  }
  void prepare()
  const page = new URLSearchParams(location.search).get('open')
  if (page) {
    // Only open views. A link must never start a camera, a timer or a write.
    history.replaceState(null, '', location.pathname)
    if (page === 'plan') planner.today()
    if (page === 'toys') view('toys')
    if (page === 'desk') desk.enter()
    if (page === 'jot') planner.action('jot')
    if (page === 'skin') planner.action('skins')
  }
  return {
    settings:
      '<div class="pInfo"><strong>网页版 · 安装与更新</strong><span id="webCache" role="status"></span><small id="webGuide">可从支持的浏览器菜单选择「安装应用」或「添加到主屏幕」。</small>' +
      (POMO_STREAM
        ? '<progress id="mediaMeter" hidden aria-label="离线素材下载进度" style="accent-color:var(--accent);width:100%;height:8px"></progress><button class="quiet" id="webMedia" hidden>保存所有离线素材</button>'
        : '') +
      '<button class="quiet" id="webInstall" hidden>安装番茄小憩</button><button id="webCheck" class="quiet" hidden>检查网页更新</button></div>',
    attach() {
      update()
      if (POMO_STREAM) bind($('webMedia'), toggleWebMedia)
      bind($('webInstall'), async () => {
        if (!offer) return
        const e = offer
        offer = null
        update()
        try {
          await e.prompt()
          await e.userChoice
        } catch {
          message = '请从浏览器菜单安装'
          update()
        }
      })
      bind($('webCheck'), async () => {
        if (!reg || checking) return
        checking = true
        message = '正在检查…'
        update()
        try {
          await reg.update()
          message = reg.waiting ? '' : reg.installing ? '正在下载更新…' : '已完成检查，暂无新版本。'
        } catch {
          message = '暂时无法连接更新服务。'
        }
        checking = false
        update()
        if (POMO_STREAM)
          setTimeout(() => {
            if (!checking && reg && !reg.waiting) {
              message = ''
              update()
            }
          }, 3000)
      })
    },
  }
}
