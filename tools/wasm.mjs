import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
const args = [
  '--edition=2021',
  '--target',
  'wasm32-unknown-unknown',
  '--crate-type=cdylib',
  '-C',
  'opt-level=3',
  '-C',
  'panic=abort',
  '-C',
  'lto=fat',
  '-C',
  'strip=symbols',
  'engine/lib.rs',
  '-o',
  'assets/material.wasm',
]
execFileSync('rustc', args, { stdio: 'inherit' })
const data = fs.readFileSync('assets/material.wasm')
const mod = new WebAssembly.Module(data)
if (WebAssembly.Module.imports(mod).length) throw Error('Unexpected imports in the material engine')
const api = new WebAssembly.Instance(mod).exports
const batch = api.create(4500, 76)
api.destroy(batch)
console.log('Rust material kernel', data.length, 'bytes')
