use super::{v, V};
// Packed position, velocity, mould-space anchor, dye, composition and state.
// The outer membrane and liquid filling use the same contact solver.
#[derive(Clone, Copy, Default)]
#[repr(C)]
pub struct Particle {
    pub x: V,
    pub velocity: V,
    pub anchor: V,
    pub color: V,
    pub filling: f32,
    pub shell_radius: f32,
    pub seal: f32,
    pub worked: f32,
    pub foam: f32,
    pub stamp: f32,
    pub seed: f32,
    pub size: f32,
}
const BUCKET: usize = 32;
const CELLS: usize = BUCKET * BUCKET * BUCKET;
const WALL: f32 = 1.976;
const MAX_CONTACTS: usize = 6;
const DT: f32 = 1. / 90.;
#[derive(Clone, Copy, Default)]
struct Pair {
    a: u16,
    b: u16,
    radius: f32,
}
#[derive(Clone, Copy, Default)]
struct Bond {
    a: u16,
    b: u16,
    rest: f32,
    active: bool,
}
#[derive(Clone, Copy, Default)]
struct Hold {
    origin: V,
    w: f32,
}
#[repr(C)]
#[derive(Clone, Copy, Default)]
pub struct Contact {
    mode: f32,
    radius: f32,
    force: f32,
    first: f32,
    from: V,
    tip: V,
    old: V,
    axis: V,
    strength: f32,
    spacing: f32,
    rot: f32,
    age: f32,
}
pub struct Medium {
    pub p: Vec<Particle>,
    pub n: usize,
    pub fibres: Vec<[f32; 4]>,
    pub settings: [f32; 24],
    pub stats: [f32; 16],
    pub contacts: [Contact; MAX_CONTACTS],
    old: Vec<V>,
    shift: Vec<V>,
    velocity_diff: Vec<V>,
    colors: Vec<V>,
    rho: Vec<f32>,
    cells: Vec<i32>,
    ptr: Vec<i32>,
    pairs: Vec<Pair>,
    np: usize,
    ranges: Vec<usize>,
    bonds: Vec<Bond>,
    nb: usize,
    grips: Vec<Hold>,
    frame: u32,
    degree: Vec<u8>,
    gate: Vec<[u16; 12]>,
}
impl Medium {
    pub fn new(max: usize) -> Self {
        Self {
            p: vec![Particle::default(); max],
            n: 0,
            fibres: vec![[0.; 4]; 256],
            settings: [0.; 24],
            stats: [0.; 16],
            contacts: [Contact::default(); MAX_CONTACTS],
            old: vec![V::ZERO; max],
            shift: vec![V::ZERO; max],
            velocity_diff: vec![V::ZERO; max],
            colors: vec![V::ZERO; max],
            rho: vec![0.; max],
            cells: vec![-1; CELLS],
            ptr: vec![-1; max],
            pairs: vec![Pair::default(); max * 38],
            np: 0,
            ranges: vec![0; max + 1],
            bonds: vec![Bond::default(); max * 6],
            nb: 0,
            grips: vec![Hold::default(); max * MAX_CONTACTS],
            frame: 0,
            degree: vec![0; max],
            gate: vec![[0; 12]; max],
        }
    }
    pub fn start(&mut self) {
        self.nb = 0;
        self.frame = 0;
        self.stats.fill(0.);
        self.contacts.fill(Contact::default());
        self.grips.fill(Hold::default());
        self.nearby();
        self.bond(true);
    }
    fn nearby(&mut self) {
        let radius = self.settings[0] * 1.79;
        let scale = (1. / radius).min(6.75);
        let r2 = radius * radius;
        self.cells.fill(-1);
        self.np = 0;
        for i in 0..self.n {
            let x = self.p[i].x;
            let a = (x.x * scale + 16.) as usize;
            let b = (x.y * scale + 16.) as usize;
            let c = (x.z * scale + 3.) as usize;
            let id = a.clamp(1, 30) + b.clamp(1, 30) * 32 + c.clamp(1, 30) * 1024;
            for iz in [id - 1024, id, id + 1024] {
                for iy in [iz - 32, iz, iz + 32] {
                    for ix in [iy - 1, iy, iy + 1] {
                        let mut h = self.cells[ix];
                        while h >= 0 {
                            let k = h as usize;
                            if self.np < self.pairs.len() && (self.p[k].x - x).sq() < r2 {
                                self.pairs[self.np] = Pair {
                                    a: i as u16,
                                    b: k as u16,
                                    radius: 0.,
                                };
                                self.np += 1;
                            }
                            h = self.ptr[k];
                        }
                    }
                }
            }
            // Each group contains only earlier particles (j < i). The first
            // accumulator written for i can therefore start directly at zero.
            self.ranges[i + 1] = self.np;
            self.ptr[i] = self.cells[id];
            self.cells[id] = i as i32;
        }
    }
    fn bond(&mut self, initial: bool) {
        let d = self.settings[0];
        let mut n = 0;
        self.degree[..self.n].fill(0);
        for j in 0..self.nb {
            let b = self.bonds[j];
            let i = b.a as usize;
            let k = b.b as usize;
            if !b.active || i >= self.n || k >= self.n {
                continue;
            }
            self.gate[i][self.degree[i] as usize] = b.b;
            self.gate[k][self.degree[k] as usize] = b.a;
            self.degree[i] += 1;
            self.degree[k] += 1;
            self.bonds[n] = b;
            n += 1
        }
        self.nb = n;
        let lim = if initial { 1.105 } else { 1.032 };
        for q in &self.pairs[..self.np] {
            let a = q.a as usize;
            let b = q.b as usize;
            if self.degree[a] >= 12 || self.degree[b] >= 12 {
                continue;
            }
            let pa = &self.p[a];
            let pb = &self.p[b];
            if pa.filling.max(pb.filling) > 0.78 || pa.stamp > 0. || pb.stamp > 0. {
                continue;
            }
            let l = (pa.x - pb.x).norm();
            if l > lim * d || l < d * 0.61 {
                continue;
            }
            if !initial && self.gate[a][..self.degree[a] as usize].contains(&q.b) {
                continue;
            }
            if self.nb >= self.bonds.len() {
                break;
            }
            self.gate[a][self.degree[a] as usize] = q.b;
            self.gate[b][self.degree[b] as usize] = q.a;
            self.degree[a] += 1;
            self.degree[b] += 1;
            self.bonds[self.nb] = Bond {
                a: q.a,
                b: q.b,
                rest: l.max(0.945 * d),
                active: true,
            };
            self.nb += 1;
        }
    }
    fn interact(&mut self) {
        for j in 0..MAX_CONTACTS {
            let t = self.contacts[j];
            let mode = t.mode as u32;
            if mode == 0 {
                continue;
            }
            let rad = t.radius.max(0.035);
            let r2 = rad * rad;
            let off = j * self.p.len();
            let dir = t.axis;
            let step = t.tip - t.old;
            for i in 0..self.n {
                let a = &mut self.p[i];
                let hand = &mut self.grips[off + i];
                let dx = a.x - t.tip;
                let bias = 1. - 0.93 * a.seal;
                if t.first > 0.5 {
                    let p = a.x - t.from;
                    let depth = if mode == 10 { 1.67 } else { 0.51 };
                    let w = (1. - (p.x * p.x + p.y * p.y + depth * p.z * p.z) / r2).max(0.);
                    hand.origin = a.x;
                    hand.w = w * w * (3. - 2. * w)
                }
                match mode {
                    // Pick up a weighted volume. Large, slow movements carry the outer ring.
                    1 | 2 | 10 => {
                        if hand.w > 0.0001 {
                            let goal = hand.origin + (t.tip - t.from);
                            let grip = if mode == 10 {
                                hand.w.max(0.01).sqrt() * 0.74
                            } else {
                                hand.w * 0.38
                            };
                            let delta = (goal - a.x) * (grip * t.force * bias);
                            a.x += delta.limit(0.092);
                            a.worked = (a.worked + delta.norm() * 0.59).min(1.);
                        } else if mode == 10 {
                            // Unlifted material grips the mat. This contact fades out as it is
                            // lifted, so a fingertip can peel the entire piece off the surface.
                            let grip = ((0.84 - a.x.z) * 1.4).clamp(0., 1.);
                            let f = grip * grip * (0.021 + 0.049 * self.settings[16]);
                            a.x += (hand.origin - a.x).limit(0.24) * f;
                        }
                    }
                    // Spherical punch or a kneading fingertip. Convey material in front of it.
                    3 | 4 => {
                        if dx.sq() < r2 {
                            let r = dx.norm();
                            let w = (1. - r / rad) * t.force;
                            a.x += (dx.unit() * (w * rad * 0.64 * bias)).limit(0.056);
                            a.worked = (a.worked + w * 0.022).min(1.);
                            self.stats[3] += w;
                        }
                    }
                    // A stroke severs bonds, then the blade separates the two fresh faces.
                    5 => {
                        let side = dx.x * dir.x + dx.y * dir.y;
                        let along = dx.y * dir.x - dx.x * dir.y;
                        if side.abs() < rad && along.abs() < t.spacing && a.x.z > t.tip.z {
                            let q = (rad - side.abs()) * t.force * bias;
                            a.x += dir * (q.copysign(side) * 0.52);
                            a.stamp = 0.94;
                            a.worked = (a.worked + 0.12).min(1.);
                            self.stats[3] += q * 2.;
                        }
                    }
                    // Spatula / roller with finite half-width.
                    6 => {
                        let b = dx.dot(dir).clamp(-t.spacing, t.spacing);
                        let delta = dx - dir * b;
                        let l = delta.norm();
                        if l < rad {
                            let w = (1. - l / rad) * t.force;
                            a.x += (delta.unit() * (w * rad * 0.61) + step * (w * 0.34))
                                .limit(0.061)
                                * bias;
                            a.worked = (a.worked + w * 0.025).min(1.);
                            self.stats[3] += w;
                        }
                    }
                    // Whisk / swirl. Angular speed falls to zero at the outer boundary.
                    7 => {
                        let r = (dx.x * dx.x + dx.y * dx.y + dx.z * dx.z * 0.21) / r2;
                        if r < 1. {
                            let w = (1. - r) * (1. - r) * t.force * bias;
                            a.x += (v(-dx.y * t.rot, dx.x * t.rot, t.strength * 0.012) * w)
                                .limit(0.046);
                            a.worked = (a.worked + 0.025 * w).min(1.)
                        }
                    }
                    // Pressurised centre flows through a new opening in the membrane.
                    8 => {
                        let distance = dx.norm();
                        if a.filling > 0.15 && distance < rad {
                            let w = (1. - distance / rad) * t.force * a.filling;
                            let goal = t.tip + dir * 0.068;
                            a.x += ((goal - a.x).unit() * (0.056 * w)).limit(0.063);
                            a.velocity += (dir * (0.71 * w)).limit(0.43)
                        }
                    }
                    // Sweeping fold around a moving line. Clamp the height at the lip.
                    9 => {
                        if hand.w > 0.0001 {
                            let p = hand.origin - t.from;
                            let along = p.x * dir.x + p.y * dir.y;
                            let side = p - dir * along;
                            let angle = t.rot;
                            let goal = t.tip
                                + side
                                + dir * (angle.cos() * along)
                                + v(0., 0., -angle.sin() * along);
                            a.x += ((goal - a.x) * (hand.w * 0.45 * bias)).limit(0.065);
                            a.worked = (a.worked + 0.021 * hand.w).min(1.)
                        }
                    }
                    // Compact scattered pieces toward a mould without resetting their pigments.
                    11 => {
                        let target = a.anchor + t.tip;
                        a.x += ((target - a.x) * 0.13).limit(0.097);
                    }
                    _ => {}
                }
            }
            if mode == 5 {
                for b in &mut self.bonds[..self.nb] {
                    if !b.active {
                        continue;
                    }
                    let u = self.p[b.a as usize].x - t.tip;
                    let v = self.p[b.b as usize].x - t.tip;
                    if (u.dot(dir) * v.dot(dir)) <= 0.
                        && u.z.max(v.z) > 0.
                        && u.sq().min(v.sq()) < (t.spacing * t.spacing + 3.5)
                    {
                        let along = u.y * dir.x - u.x * dir.y;
                        if along.abs() < t.spacing + 0.034 {
                            b.active = false;
                            self.stats[1] += 1.
                        }
                    }
                }
            }
            self.contacts[j].first = 0.;
            self.contacts[j].old = t.tip;
        }
    }
    fn bonds(&mut self) {
        let d = self.settings[0];
        let k = self.settings[1];
        let memory = self.settings[3];
        let cutoff = self.settings[11];
        let tack = self.settings[16];
        let mut nf = 0usize;
        let mut longest: f32 = 0.;
        let mut pulling = false;
        for t in &self.contacts {
            if t.mode == 10. {
                pulling = true
            }
        }
        let onset = if pulling { 1.13 } else { 1.31 };
        for q in &mut self.bonds[..self.nb] {
            if !q.active {
                continue;
            }
            let i = q.a as usize;
            let j = q.b as usize;
            let a = &self.p[i];
            let b = &self.p[j];
            let delta = b.x - a.x;
            let l = delta.norm().max(0.0001);
            // A thinning filament carries less load as its length grows. Once the
            // chain breaks, the two ends recoil in opposite directions.
            let limit = cutoff * (1. + tack * (1.27 + 1.17 * a.seed));
            if l > d * limit {
                q.active = false;
                self.stats[1] += 1.;
                if tack > 0.1 {
                    let f = delta * (0.006 * tack / l);
                    self.shift[i] += f;
                    self.shift[j] -= f;
                    self.stats[10] += 1.;
                }
                continue;
            }
            let drawn = ((l / d - onset) * 1.61).clamp(0., 1.);
            if tack > 0.027
                && l > d * 1.52
                && a.seal.max(b.seal) < 0.5
                && a.stamp.max(b.stamp) < 0.01
            {
                longest = longest.max(l);
                if nf < self.fibres.len() {
                    self.fibres[nf] = [i as f32, j as f32, l, limit * d];
                    nf += 1;
                }
            }
            let stretch = l - q.rest;
            let yielding = (stretch.abs() - d * 0.105).max(0.);
            q.rest =
                (q.rest + yielding.copysign(stretch) * memory * 0.044).clamp(d * 0.868, d * 1.32);
            let f =
                k * (1. - (b.filling + a.filling) * 0.39) * (1. - drawn * (tack * 1.56).min(0.978));
            let diff = delta * ((stretch * f / l).clamp(-0.053, 0.121));
            self.shift[i] += diff;
            self.shift[j] -= diff;
            self.stats[2] += stretch.abs()
        }
        self.stats[8] = nf as f32;
        self.stats[9] = longest;
    }
    // Symmetric corrections retain the pair centre of mass. Density uses two
    // compact support kernels, with a short-range repulsion at high packing.
    fn solve(&mut self, iteration: usize) {
        let d = self.settings[0];
        let h = d * 1.74;
        // Positions are fixed across the density and pressure passes.
        for i in 0..self.n {
            let x = self.p[i].x;
            let mut density = 0.;
            for q in &mut self.pairs[self.ranges[i]..self.ranges[i + 1]] {
                let j = q.b as usize;
                let r = (x - self.p[j].x).norm();
                q.radius = r;
                let f = (1. - r / h).max(0.);
                density += f * f;
                self.rho[j] += f * f;
            }
            self.rho[i] = density;
        }
        let cohesion = self.settings[5];
        let bulk = self.settings[9];
        for i in 0..self.n {
            let a = &self.p[i];
            let mut total = V::ZERO;
            for q in &self.pairs[self.ranges[i]..self.ranges[i + 1]] {
                let j = q.b as usize;
                let b = &self.p[j];
                let delta = b.x - a.x;
                let r = q.radius.max(0.00001);
                if r >= h {
                    continue;
                }
                let f = 1. - r / h;
                let dist = d * (0.5 * (a.size + b.size) + 0.09 * (a.foam + b.foam));
                let repulsion = (dist - r).max(0.) * 0.216;
                let excess = (self.rho[i] + self.rho[j]) * 0.5 - 2.23;
                let pressure = excess.clamp(-0.081, 1.53) * f * bulk * d;
                let adhesion = if a.stamp.max(b.stamp) > 0. || r < dist * 0.93 {
                    0.
                } else {
                    cohesion * f * d * (1. - 0.55 * (a.filling + b.filling) * 0.5)
                };
                let correction = delta * ((pressure + repulsion - adhesion) / r);
                total -= correction;
                self.shift[j] += correction;
            }
            self.shift[i] = total;
        }
        if iteration == 0 {
            self.bonds()
        }
        for i in 0..self.n {
            let a = &mut self.p[i];
            a.x += self.shift[i].limit(d * 0.297);
            if a.seal > 0.01 {
                a.x = a.x.lerp(a.anchor, a.seal * 0.39)
            }
            a.x.z = a.x.z.clamp(0.047 * a.size, 2.22);
            a.x.x = a.x.x.clamp(-WALL, WALL);
            a.x.y = a.x.y.clamp(-WALL, WALL)
        }
    }
    pub fn step(&mut self) {
        let n = self.n;
        if n == 0 {
            return;
        }
        let g = self.settings[6];
        let elasticity = self.settings[4];
        let viscosity = self.settings[2];
        self.stats[..8].fill(0.);
        for i in 0..n {
            let a = &mut self.p[i];
            self.old[i] = a.x;
            let damp = (self.settings[12] + a.filling * 0.04).min(0.997);
            a.velocity.z -= DT * g * (1. - a.seal);
            a.x += a.velocity.limit(6.8) * (DT * damp);
            let elastic = elasticity * (1. - a.worked * 0.91) * (1. - a.filling * 0.96);
            a.x += (a.anchor - a.x) * elastic;
            a.stamp = (a.stamp - DT).max(0.);
        }
        self.interact();
        self.nearby();
        if self.frame % 14 == 0 {
            self.bond(false)
        }
        self.solve(0);
        self.solve(1);
        for i in 0..n {
            let a = &mut self.p[i];
            let mut speed = (a.x - self.old[i]) * (1. / DT);
            if a.x.z < 0.052 * a.size {
                let damping = 0.65 + a.filling * 0.22 - self.settings[16] * 0.14;
                speed.x *= damping;
                speed.y *= damping;
                if a.velocity.z < -0.54 {
                    self.stats[4] += (-a.velocity.z) * 0.56;
                    speed.z = (-a.velocity.z) * self.settings[8]
                } else {
                    speed.z = speed.z.max(0.)
                }
            }
            a.velocity = speed.limit(6.8);
        }
        let h = self.settings[0] * 1.77;
        let mix = self.settings[7];
        for i in 0..n {
            let a = &self.p[i];
            let mut difference = V::ZERO;
            let mut tint = V::ZERO;
            for q in &self.pairs[self.ranges[i]..self.ranges[i + 1]] {
                let j = q.b as usize;
                let b = &self.p[j];
                let dv = b.velocity - a.velocity;
                let dr = b.x - a.x;
                let r = dr.norm().max(0.0001);
                let w = (1. - r / h).max(0.);
                let w2 = w * w;
                let qv = dv * (viscosity * w2 * (1. - 0.31 * (a.filling + b.filling)));
                difference += qv;
                self.velocity_diff[j] -= qv;
                let shear = dv.norm().min(2.);
                let k =
                    (mix * w2 * (shear - 0.07).max(0.) * (a.worked + b.worked + 0.07)).min(0.024);
                let dc = (b.color - a.color) * k;
                tint += dc;
                self.colors[j] -= dc;
                self.stats[5] += k;
                self.stats[6] += shear * w2;
            }
            self.velocity_diff[i] = difference;
            self.colors[i] = tint;
        }
        for i in 0..n {
            let a = &mut self.p[i];
            a.velocity = (a.velocity + self.velocity_diff[i]).limit(6.4);
            a.color += self.colors[i];
            self.stats[0] += a.velocity.sq();
            a.foam *= 0.9998;
            if a.stamp > 0.01 {
                a.worked = a.worked.max(0.91)
            }
        }
        self.stats[7] = self.nb as f32;
        self.frame += 1;
    }
}
