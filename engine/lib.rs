//! Fixed step viscoelastic material and smooth implicit surface for PomoPlay.
//! No external Rust packages. JS owns one live Model and reads typed views
//! into its fixed-capacity buffers. No allocations during a simulation step.
use std::ops::{Add, AddAssign, Mul, Neg, Sub, SubAssign};
mod medium;
mod surface;
use medium::{Medium, Particle};
use surface::Surface;

#[repr(C)]
#[derive(Copy, Clone, Default, Debug)]
pub struct V {
    pub x: f32,
    pub y: f32,
    pub z: f32,
}
pub fn v(x: f32, y: f32, z: f32) -> V {
    V { x, y, z }
}
impl Add for V {
    type Output = V;
    fn add(self, r: V) -> V {
        v(self.x + r.x, self.y + r.y, self.z + r.z)
    }
}
impl Sub for V {
    type Output = V;
    fn sub(self, r: V) -> V {
        v(self.x - r.x, self.y - r.y, self.z - r.z)
    }
}
impl Neg for V {
    type Output = V;
    fn neg(self) -> V {
        v(-self.x, -self.y, -self.z)
    }
}
impl Mul<f32> for V {
    type Output = V;
    fn mul(self, r: f32) -> V {
        v(self.x * r, self.y * r, self.z * r)
    }
}
impl AddAssign for V {
    fn add_assign(&mut self, r: V) {
        *self = *self + r;
    }
}
impl SubAssign for V {
    fn sub_assign(&mut self, r: V) {
        *self = *self - r;
    }
}
impl V {
    pub const ZERO: V = V {
        x: 0.,
        y: 0.,
        z: 0.,
    };
    pub fn dot(self, b: V) -> f32 {
        self.x * b.x + self.y * b.y + self.z * b.z
    }
    pub fn sq(self) -> f32 {
        self.dot(self)
    }
    pub fn norm(self) -> f32 {
        self.sq().sqrt()
    }
    pub fn unit(self) -> V {
        self * (1. / self.norm().max(1.0e-7))
    }
    pub fn lerp(self, b: V, t: f32) -> V {
        self + (b - self) * t
    }
    pub fn limit(self, l: f32) -> V {
        if self.sq() > l * l {
            self.unit() * l
        } else {
            self
        }
    }
}
pub struct Model {
    body: Medium,
    surf: Surface,
}
#[no_mangle]
pub extern "C" fn create(max: u32, res: u32) -> *mut Model {
    assert_eq!(std::mem::size_of::<Particle>(), 20 * 4);
    Box::into_raw(Box::new(Model {
        body: Medium::new(max.clamp(1, 8192) as usize),
        surf: Surface::new(res.clamp(48, 136) as usize),
    }))
}
#[no_mangle]
pub unsafe extern "C" fn destroy(m: *mut Model) {
    drop(Box::from_raw(m));
}
#[no_mangle]
pub extern "C" fn addr(m: &mut Model, field: u32) -> usize {
    match field {
        0 => m.body.p.as_ptr() as usize,
        1 => m.body.settings.as_ptr() as usize,
        2 => m.body.stats.as_ptr() as usize,
        3 => m.surf.vertices.as_ptr() as usize,
        4 => m.surf.indices.as_ptr() as usize,
        5 => m.body.contacts.as_ptr() as usize,
        6 => m.surf.vertices.len(),
        7 => m.surf.indices.len(),
        8 => m.surf.nv,
        9 => m.surf.ni,
        10 => m.body.fibres.as_ptr() as usize,
        11 => m.surf.reference.as_ptr() as usize,
        _ => 0,
    }
}
#[no_mangle]
pub extern "C" fn populate(m: &mut Model, n: usize, rebuild: bool) {
    m.body.n = n.min(m.body.p.len());
    if rebuild {
        m.body.start();
    }
}
#[no_mangle]
pub extern "C" fn step(m: &mut Model) {
    m.body.step()
}
#[no_mangle]
pub extern "C" fn extract(m: &mut Model) {
    m.surf.build(
        &m.body.p[..m.body.n],
        m.body.settings[0],
        m.body.settings[10],
    );
}
#[no_mangle]
pub extern "C" fn reset_bonds(m: &mut Model) {
    m.body.start()
}
