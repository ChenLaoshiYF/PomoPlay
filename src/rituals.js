// Device-local context for a rest session. Keep personal photos, actual audio
// and playback position out of cross-device planner exports.
const key = 'pomoplay.previous-scene1'
export function restContext(storage, timer, world) {
  const { mix, land } = world
  function matches(entry) {
    const s = timer.s
    return !!s.mode && !!s.started && entry?.started === s.started && entry.token === s.token
  }
  function read() {
    try {
      const entry = JSON.parse(storage.getItem(key))
      if (
        matches(entry) &&
        typeof entry.scene === 'string' &&
        entry.levels &&
        typeof entry.levels === 'object'
      )
        return entry
    } catch {}
  }
  let previous = read()
  function begin() {
    if (previous || !timer.s.mode || !timer.s.started) return
    previous = {
      started: timer.s.started,
      token: timer.s.token,
      scene: land.options.id,
      levels: { ...mix.levels },
      playing: mix.playing,
      until: mix.until,
    }
    try {
      storage.setItem(key, JSON.stringify(previous))
    } catch {}
  }
  function finish(restore) {
    const state = previous
    previous = null
    if (!state) return
    try {
      const saved = JSON.parse(storage.getItem(key))
      if (saved?.token === state.token && saved.started === state.started) storage.removeItem(key)
    } catch {}
    if (!restore) return
    world.scene(state.scene)
    const end = Number.isSafeInteger(state.until) ? state.until : 0
    // A sleep timer is an absolute deadline. Never restart an expired sound.
    const play = state.playing === true && (!end || end > Date.now())
    if (!play) mix.stop()
    mix.until = play ? end : 0
    mix.select(state.levels, play)
    world.apply()
  }
  function change(kind, restore) {
    if (kind === 'external') {
      if (!matches(previous)) previous = read()
    } else if (kind === 'restore' || (kind === 'timer' && !matches(previous))) {
      finish(restore)
    }
  }
  return { begin, finish, change }
}
