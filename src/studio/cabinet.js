// The metadata is small enough to show at startup. Bulk simulation snapshots
// live in IndexedDB. Browsers denying storage still support the current session.
export class Cabinet {
  constructor() {
    this.memory = new Map()
    this.available = false
    this.db = null
  }
  connect() {
    if (this.db) return this.db
    this.db = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) {
        reject(Error('Storage is unavailable'))
        return
      }
      const r = indexedDB.open('PomoPlay.works', 1)
      r.onupgradeneeded = () => r.result.createObjectStore('pieces', { keyPath: 'uid' })
      r.onsuccess = () => {
        this.available = true
        resolve(r.result)
      }
      r.onerror = () => reject(r.error)
      r.onblocked = () => reject(Error('Waiting for another window'))
    })
    return this.db
  }
  async run(mode, fn) {
    const db = await this.connect()
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('pieces', mode)
      const op = fn(tx.objectStore('pieces'))
      tx.oncomplete = () => resolve(op.result)
      tx.onerror = () => reject(tx.error)
      tx.onabort = () => reject(tx.error)
    })
  }
  async all() {
    let a = []
    try {
      a = await this.run('readonly', (s) => s.getAll())
    } catch {}
    for (const q of a) this.memory.set(q.uid, q)
    return [...this.memory.values()].sort((a, b) => b.at - a.at)
  }
  async add(entry) {
    let ok = true
    try {
      await this.run('readwrite', (s) => s.put(entry))
    } catch {
      ok = false
    }
    this.memory.set(entry.uid, entry)
    return ok
  }
  async remove(entry) {
    if (this.available) await this.run('readwrite', (s) => s.delete(entry.uid))
    this.memory.delete(entry.uid)
  }
}
export function capture(e) {
  const q = document.createElement('canvas')
  q.width = q.height = 232
  const c = q.getContext('2d'),
    pic = e.canvas
  const d = Math.min(pic.width, pic.height) * 0.911
  c.drawImage(pic, (pic.width - d) / 2, (pic.height - d) / 2, d, d, 0, 0, 232, 232)
  return q.toDataURL('image/webp', 0.87)
}
