// The same action is used by a native button, a keyboard binding and an
// Android shortcut. Button owners can be removed without retaining closures.
const operations = new Map(),
  local = new WeakMap(),
  busy = new WeakSet()
let report = (e) => console.error(e)
export function command(name, fn) {
  if (operations.has(name)) throw Error('Duplicate command ' + name)
  operations.set(name, fn)
}
export function execute(name, ...params) {
  const fn = operations.get(name)
  if (!fn) throw Error('Unknown command ' + name)
  return fn(...params)
}
export function bind(el, fn, label) {
  if (!el) return
  if (!el.matches('button')) el.dataset.localControl = ''
  local.set(el, fn)
  if (label) el.setAttribute('aria-label', label)
  return fn
}
export function route(el, name) {
  el.dataset.cmd = name
  local.delete(el)
}
export function dispatchControls(onError) {
  report = onError
  document.addEventListener('click', (e) => {
    const b = e.target.closest?.('button,[data-cmd],[data-local-control]')
    if (!b || e.defaultPrevented || b.disabled || b.closest('[inert]') || busy.has(b)) return
    const handler = local.get(b)
    if (!handler && !b.dataset.cmd) return
    try {
      const result = handler ? handler.call(b, e) : execute(...b.dataset.cmd.split(':'))
      if (result?.then) {
        busy.add(b)
        b.setAttribute('aria-busy', 'true')
        Promise.resolve(result)
          .catch(report)
          .finally(() => {
            busy.delete(b)
            b.removeAttribute('aria-busy')
          })
      }
    } catch (err) {
      report(err)
    }
  })
}
export function via(name) {
  return (event) => execute(name, event)
}
export function commands() {
  return [...operations.keys()]
}

// Used by the offline interaction audit. Does not invoke the handler or expose
// references to local closures, which may contain unsaved text.
export function controlType(el) {
  if (local.has(el)) return 'local'
  const [cmd] = el.dataset.cmd?.split(':') || []
  if (cmd) return operations.has(cmd) ? 'command' : 'unknown'
  if (el.type === 'submit' && el.form?.onsubmit) return 'submit'
  return 'unbound'
}
