import { gridGame, sortWater } from '../src/puzzle.js'
import { maze } from '../src/play.js'
import assert from 'node:assert/strict'
const e = { sound: { buzz() {}, play() {} }, hint() {}, draw() {}, hands: new Map() }
const gridPoint = (k, n, h = n) => ({
  x: (2.06 / n) * ((k % n) - (n - 1) / 2),
  y: (2.06 / n) * ((h - 1) / 2 - ((k / n) | 0)),
})
let tries = 0
for (let mode = 0; mode < 3; mode++)
  for (let trial = 0; trial < 45; trial++) {
    for (const name of ['order', 'color', 'pairs', 'slide', 'lights', 'wire']) {
      const game = gridGame(name)(e, mode),
        initial = game.state().a
      const n = name === 'pairs' ? [4, 4, 6][mode] : Math.sqrt(initial.length)
      const click = (j) => game.down(gridPoint(j, n, initial.length / n))
      if (name === 'pairs') {
        for (let j = 0; j < initial.length / 2; j++) {
          const a = initial.indexOf(j),
            b = initial.lastIndexOf(j)
          assert(a !== b)
          click(a)
          click(b)
        }
        assert(game.state().done)
      } else if (name === 'color' || name === 'order') {
        for (let i = 0; i < n * n; i++) {
          const k = game.state().a.indexOf(i)
          if (name === 'color') {
            if (i !== k) {
              click(i)
              click(k)
            }
          } else click(k)
        }
        assert(game.state().done)
      } else if (name === 'slide') {
        const hole = initial.indexOf(n * n - 1)
        let inv = 0
        for (let i = 0; i < n * n; i++)
          if (i !== hole) for (let j = i + 1; j < n * n; j++) if (initial[i] > initial[j]) inv++
        assert.equal(n % 2 ? inv % 2 : (inv + n - Math.floor(hole / n)) % 2, n % 2 ? 0 : 1)
        const adj = hole >= n ? hole - n : hole + n
        click(adj)
        assert.equal(game.state().a.indexOf(n * n - 1), adj)
      } else if (name === 'wire') {
        assert.equal(
          initial.map((k) => k.toString(2).split('1').length - 1).reduce((a, b) => a + b),
          2 * (n * n - 1),
        )
        assert(game.state().connected < n * n)
        const k = initial.findIndex((x) => x !== 15)
        click(k)
        assert.notEqual(game.state().a[k], initial[k])
      } else {
        assert(initial.includes(1))
        click(0)
        const a = game.state().a
        assert.equal(initial.filter((v, k) => v !== a[k]).length, 3)
      }
      tries++
    }
    const z = maze(e, mode),
      walls = z.state().walls,
      N = Math.sqrt(walls.length)
    const todo = [0],
      parent = new Map([[0, null]])
    for (const j of todo) {
      const neighbors = [j + 1, j + N, j - 1, j - N]
      for (let i = 0; i < 4; i++)
        if (!(walls[j] & (1 << i))) {
          const next = neighbors[i]
          assert(next >= 0 && next < walls.length)
          assert(!(walls[next] & (1 << (i + 2) % 4)))
          if (!parent.has(next)) {
            parent.set(next, j)
            todo.push(next)
          }
        }
    }
    assert.equal(parent.size, N * N)
    const path = []
    for (let k = walls.length - 1; k; k = parent.get(k)) path.unshift(k)
    for (const k of path)
      z.move({
        delay: 0,
        x: (2.13 / N) * ((k % N) - (N - 1) / 2),
        y: (2.13 / N) * ((N - 1) / 2 - ((k / N) | 0)),
      })
    assert(z.state().done)
    const pour = sortWater(e, mode),
      start = pour.state().bottles,
      n = start.length - 2
    const tap = (k) => {
      const rows = n > 3 ? 2 : 1,
        m = Math.ceil((n + 2) / rows),
        r = Math.floor(k / m),
        cols = Math.min(m, n + 2 - r * m)
      pour.down({ x: ((k % m) - (cols - 1) / 2) * 0.46, y: rows === 1 ? 0.091 : 0.591 - r * 1.04 })
    }
    assert.deepEqual(
      start.flat().sort((a, b) => a - b),
      Array.from({ length: 4 * n }, (_, k) => k >> 2),
    )
    assert(start.some((t) => !t.length))
    const src = start.findIndex((t) => t.length)
    tap(src)
    tap(start.findIndex((t) => !t.length))
    assert.notDeepEqual(pour.state().bottles, start)
    if (!pour.state().won) {
      pour.down({ x: 0, y: -1.16 })
      assert.deepEqual(pour.state().bottles, start)
    }
    tries += 2
  }
console.log('passed', tries, 'puzzle checks, 45 generations per mode across 8 games')
