//! Particle kernel splat and dual-cell surface reconstruction.
//! The returned mesh may change topology, including splitting and coalescence.
use super::{v, Particle, V};
#[derive(Copy, Clone, Default)]
#[repr(C)]
pub struct Vertex {
    p: V,
    normal: V,
    pigment: V,
    filling: f32,
    crease: f32,
    foam: f32,
}
#[derive(Copy, Clone, Default)]
struct Accum {
    // Carry the inverse displacement with the pigment. Surface vertices have
    // no persistent indices, including after a strand divides or joins.
    drift: V,
    color: V,
    inner: f32,
    foam: f32,
}
pub struct Surface {
    nx: usize,
    nz: usize,
    scalar: Vec<f32>,
    // Occupied half-open span of each x scanline. Aggregate particle
    // footprints as they are splatted, then only clear these rows next frame.
    active: Vec<(usize, usize)>,
    traits: Vec<Accum>,
    map: Vec<u32>,
    edge: [(usize, usize); 12],
    origin: V,
    pitch: f32,
    pub vertices: Vec<Vertex>,
    pub reference: Vec<V>,
    pub indices: Vec<u32>,
    pub nv: usize,
    pub ni: usize,
    lap: Vec<V>,
    count: Vec<u16>,
    normals: Vec<V>,
}
impl Surface {
    pub fn new(nx: usize) -> Self {
        let nz = (nx as f32 * 0.625).ceil() as usize + 2;
        let n = nx * nx * nz;
        let length = (nx * nx * 6).min(82000);
        let pitch = 4.52 / (nx - 1) as f32;
        Self {
            nx,
            nz,
            origin: v(-2.26, -2.26, -0.22),
            pitch,
            scalar: vec![0.; n],
            active: vec![(nx, 0); nx * nz],
            traits: vec![Accum::default(); n],
            map: vec![0; n],
            edge: [
                (0, 1),
                (2, 3),
                (4, 5),
                (6, 7),
                (0, 2),
                (1, 3),
                (4, 6),
                (5, 7),
                (0, 4),
                (1, 5),
                (2, 6),
                (3, 7),
            ],
            vertices: vec![Vertex::default(); length],
            reference: vec![V::ZERO; length],
            indices: vec![0; length * 7],
            nv: 0,
            ni: 0,
            lap: vec![V::ZERO; length],
            count: vec![0; length],
            normals: vec![V::ZERO; length],
        }
    }
    fn splat(&mut self, particles: &[Particle], diam: f32) {
        let nx = self.nx;
        for (row, range) in self.active.iter_mut().enumerate() {
            let (lo, hi) = *range;
            if hi > lo {
                let start = row * nx + lo;
                let end = row * nx + hi;
                self.scalar[start..end].fill(0.);
                self.traits[start..end].fill(Accum::default());
                *range = (nx, 0);
            }
        }
        let max = nx - 2;
        let mxz = self.nz - 2;
        let inv = 1. / self.pitch;
        for a in particles {
            let u = (a.x - self.origin) * inv;
            let radius = (diam * 1.612 * (a.size + 0.115 * a.foam) * inv).max(1.66);
            let k = 1. / (radius * radius);
            let x0 = ((u.x - radius).ceil() as usize).max(1);
            let x1 = ((u.x + radius) as usize).min(max);
            if x1 < x0 {
                continue;
            }
            for iz in ((u.z - radius).ceil() as usize).max(1)..=((u.z + radius) as usize).min(mxz) {
                let z = iz as f32 - u.z;
                let zz = 1. - z * z * k;
                for iy in
                    ((u.y - radius).ceil() as usize).max(1)..=((u.y + radius) as usize).min(max)
                {
                    let y = iy as f32 - u.y;
                    let yz = zz - y * y * k;
                    if yz <= 0. {
                        continue;
                    }
                    let row = iz * nx + iy;
                    let base = row * nx;
                    let span = &mut self.active[row];
                    span.0 = span.0.min(x0);
                    span.1 = span.1.max(x1 + 1);
                    for ix in x0..=x1 {
                        let x = ix as f32 - u.x;
                        let r = yz - x * x * k;
                        if r <= 0. {
                            continue;
                        }
                        let weight = r * r * r;
                        let id = base + ix;
                        self.scalar[id] += weight;
                        let b = &mut self.traits[id];
                        b.color += a.color * weight;
                        b.drift += (a.anchor - a.x) * weight;
                        b.inner += a.filling * weight;
                        b.foam += a.foam * weight;
                    }
                }
            }
        }
    }
    fn quad(&mut self, id: usize, u: usize, v: usize, front: bool) {
        let a = self.map[id];
        let b = self.map[id - u];
        let c = self.map[id - u - v];
        let d = self.map[id - v];
        if self.ni + 6 >= self.indices.len() || a == 0 || b == 0 || c == 0 || d == 0 {
            return;
        }
        let (a, b, c, d) = (a - 1, b - 1, c - 1, d - 1);
        let idx = if front {
            [a, b, c, a, c, d]
        } else {
            [a, d, c, a, c, b]
        };
        self.indices[self.ni..self.ni + 6].copy_from_slice(&idx);
        self.ni += 6;
        // Every quad adds its perimeter. Shared edges receive equal weight.
        for (i, j) in [(a, b), (b, c), (c, d), (d, a)] {
            let i = i as usize;
            let j = j as usize;
            self.lap[i] += self.vertices[j].p;
            self.lap[j] += self.vertices[i].p;
            self.normals[i] += self.vertices[j].normal;
            self.normals[j] += self.vertices[i].normal;
            self.count[i] += 1;
            self.count[j] += 1;
        }
    }
    pub fn build(&mut self, particles: &[Particle], diam: f32, threshold: f32) {
        self.nv = 0;
        self.ni = 0;
        let n = self.nx;
        let zstep = n * n;
        self.splat(particles, diam);
        let corners = [0, 1, n, n + 1, zstep, zstep + 1, zstep + n, zstep + n + 1];
        let iso = threshold.clamp(0.38, 1.63);
        for k in 0..self.nz - 1 {
            for j in 0..n - 1 {
                // A dual cell uses the union of four rows and one voxel to
                // the left of each. Every sign-changing edge visits all four
                // of its owners before quad() can read their current indices.
                let row = k * n + j;
                let (a, b) = self.active[row];
                let (c, d) = self.active[row + 1];
                let (e, f) = self.active[row + n];
                let (g, h) = self.active[row + n + 1];
                let left = a.min(c).min(e).min(g).saturating_sub(1);
                let right = b.max(d).max(f).max(h).min(n - 1);
                for i in left..right {
                    let id = row * n + i;
                    let f = &self.scalar;
                    let a = f[id] > iso;
                    if a == (f[id + 1] > iso)
                        && a == (f[id + n] > iso)
                        && a == (f[id + n + 1] > iso)
                        && a == (f[id + zstep] > iso)
                        && a == (f[id + zstep + 1] > iso)
                        && a == (f[id + zstep + n] > iso)
                        && a == (f[id + zstep + n + 1] > iso)
                    {
                        self.map[id] = 0;
                        continue;
                    }
                    if self.nv >= self.vertices.len() {
                        return;
                    }
                    let mut x = V::ZERO;
                    let mut count = 0.;
                    for &(b, c) in &self.edge {
                        let d1 = f[id + corners[b]];
                        let d2 = f[id + corners[c]];
                        if (d1 > iso) == (d2 > iso) {
                            continue;
                        }
                        let t = (iso - d1) / (d2 - d1);
                        x.x += (b & 1) as f32 + if c - b == 1 { t } else { 0. };
                        x.y += ((b >> 1) & 1) as f32 + if c - b == 2 { t } else { 0. };
                        x.z += ((b >> 2) & 1) as f32 + if c - b == 4 { t } else { 0. };
                        count += 1.;
                    }
                    x = x * (1. / count);
                    let mut pigment = V::ZERO;
                    let mut drift = V::ZERO;
                    let mut normal = V::ZERO;
                    let mut inner = 0.;
                    let mut foam = 0.;
                    let mut den = 0.;
                    for l in 0..8 {
                        let w = (if l & 1 == 0 { 1. - x.x } else { x.x })
                            * (if l & 2 == 0 { 1. - x.y } else { x.y })
                            * (if l & 4 == 0 { 1. - x.z } else { x.z });
                        let u = id + corners[l];
                        let attr = &self.traits[u];
                        pigment += attr.color * w;
                        drift += attr.drift * w;
                        inner += attr.inner * w;
                        foam += attr.foam * w;
                        den += f[u] * w;
                        if u >= zstep && u + zstep < f.len() {
                            normal += v(
                                f[u - 1] - f[u + 1],
                                f[u - n] - f[u + n],
                                f[u - zstep] - f[u + zstep],
                            ) * w;
                        }
                    }
                    let r = 1. / den.max(0.0001);
                    let pos = self.origin + (v(i as f32, j as f32, k as f32) + x) * self.pitch;
                    self.reference[self.nv] = pos + drift * r;
                    self.vertices[self.nv] = Vertex {
                        p: pos,
                        normal: normal.unit(),
                        pigment: pigment * r,
                        filling: inner * r,
                        crease: 0.,
                        foam: foam * r,
                    };
                    self.normals[self.nv] = V::ZERO;
                    self.lap[self.nv] = V::ZERO;
                    self.count[self.nv] = 0;
                    self.nv += 1;
                    self.map[id] = self.nv as u32;
                    let xq = a != (f[id + 1] > iso);
                    let yq = a != (f[id + n] > iso);
                    let zq = a != (f[id + zstep] > iso);
                    if xq && j > 0 && k > 0 {
                        self.quad(id, n, zstep, a)
                    }
                    if yq && k > 0 && i > 0 {
                        self.quad(id, zstep, 1, a)
                    }
                    if zq && i > 0 && j > 0 {
                        self.quad(id, 1, n, a)
                    }
                }
            }
        }
        for i in 0..self.nv {
            let b = &mut self.vertices[i];
            let w = 1. / (self.count[i].max(1) as f32);
            let n = self.normals[i] * w;
            b.normal = (b.normal * 0.34 + n * 0.66).unit();
            let d = self.lap[i] * w - b.p;
            b.crease = (d.dot(b.normal) * (3.3 / self.pitch)).clamp(-1., 1.);
            b.p += d * 0.48;
            self.reference[i] += d * 0.48;
        }
        // A positive/negative pass damps the grid-scale staircase without
        // recursively shrinking narrow necks. Use the four perimeter edges,
        // never the arbitrary diagonal used to triangulate a quad.
        for gain in [0.47, -0.43] {
            self.lap[..self.nv].fill(V::ZERO);
            self.normals[..self.nv].fill(V::ZERO);
            for q in self.indices[..self.ni].chunks_exact(6) {
                let (a, b, c, d) = (q[0], q[1], q[2], q[5]);
                for (x, y) in [(a, b), (b, c), (c, d), (d, a)] {
                    let (i, j) = (x as usize, y as usize);
                    let p = &self.vertices[i];
                    let t = &self.vertices[j];
                    let w = (0.34 + 0.66 * p.normal.dot(t.normal)).clamp(0., 1.);
                    let delta = (t.p - p.p) * w;
                    let bend = (t.normal - p.normal) * w;
                    self.lap[i] += delta;
                    self.lap[j] += delta * -1.;
                    self.normals[i] += bend;
                    self.normals[j] += bend * -1.;
                }
            }
            for i in 0..self.nv {
                let b = &mut self.vertices[i];
                let w = 1. / (self.count[i].max(1) as f32);
                let d = self.lap[i] * (gain * w);
                b.p += d;
                self.reference[i] += d;
                b.normal = (b.normal + self.normals[i] * (0.44 * w)).unit();
            }
        }
    }
}
