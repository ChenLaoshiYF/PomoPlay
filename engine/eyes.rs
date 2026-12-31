//! Fixed-resolution inference for the opt-in, one-person desk perspective.
//! Model parameters: YuNet, Shiqi Yu et al., MIT. See THIRD_PARTY_NOTICES.
//! Only this worker's WebAssembly memory receives the transient video pixels.
include!("layers.rs");

#[repr(align(4))]
struct Aligned([u8; BYTES]);
static WEIGHTS: Aligned = Aligned(*include_bytes!("weights.bin"));

fn pack(first: usize, last: usize) -> &'static [f32] {
    // Wasm is little endian and the generated f32 packs have 4-byte alignment.
    let words = unsafe { std::slice::from_raw_parts(WEIGHTS.0.as_ptr().cast::<f32>(), BYTES / 4) };
    &words[first..last]
}

#[inline(always)]
fn madd<const N: usize>(dst: &mut [f32], w: &[f32], x: f32) {
    for k in 0..N {
        dst[k] += x * w[k]
    }
}

fn stem(src: &[f32], side: usize, pack: &[f32]) -> Vec<f32> {
    let h = side / 2;
    let mut out = vec![0.; h * h * 16];
    for r in 0..h {
        for col in 0..h {
            let p = 16 * (r * h + col);
            let dst = &mut out[p..p + 16];
            dst.copy_from_slice(&pack[..16]);
            for j in 0..3 {
                let y = (2 * r + j).wrapping_sub(1);
                if y >= side {
                    continue;
                }
                for i in 0..3 {
                    let x = (2 * col + i).wrapping_sub(1);
                    if x >= side {
                        continue;
                    }
                    for c in 0..3 {
                        let at = 16 * (1 + (j * 3 + i) * 3 + c);
                        madd::<16>(dst, &pack[at..at + 16], src[(y * side + x) * 3 + c]);
                    }
                }
            }
        }
    }
    out
}

fn point<const I: usize, const O: usize>(src: &[f32], side: usize, pack: &[f32]) -> Vec<f32> {
    let mut out = vec![0.; side * side * O];
    for (d, s) in out.chunks_exact_mut(O).zip(src.chunks_exact(I)) {
        d.copy_from_slice(&pack[..O]);
        for (w, &v) in pack[O..].chunks_exact(O).zip(s) {
            madd::<O>(d, w, v);
        }
    }
    out
}

fn spatial<const N: usize>(src: &[f32], side: usize, pack: &[f32]) -> Vec<f32> {
    let mut out = vec![0.; src.len()];
    for (p, d) in out.chunks_exact_mut(N).enumerate() {
        d.copy_from_slice(&pack[..N]);
        for j in 0..3 {
            let y = (p / side + j).wrapping_sub(1);
            if y >= side {
                continue;
            }
            for i in 0..3 {
                let x = (p % side + i).wrapping_sub(1);
                if x >= side {
                    continue;
                }
                let at = (y * side + x) * N;
                let offset = (1 + j * 3 + i) * N;
                let w = &pack[offset..offset + N];
                let s = &src[at..at + N];
                for c in 0..N {
                    d[c] += w[c] * s[c]
                }
            }
        }
    }
    out
}

fn pool<const N: usize>(src: &[f32], side: usize) -> Vec<f32> {
    let mut out = vec![0.; src.len() / 4];
    for (p, d) in out.chunks_exact_mut(N).enumerate() {
        let i = ((p / (side / 2)) * side + p % (side / 2)) * 2 * N;
        let a = &src[i..i + 2 * N];
        let j = i + side * N;
        let b = &src[j..j + 2 * N];
        for k in 0..N {
            d[k] = a[k].max(a[k + N]).max(b[k]).max(b[k + N]);
        }
    }
    out
}

fn double<const N: usize>(src: &[f32], side: usize) -> Vec<f32> {
    let mut out = vec![0.; src.len() * 4];
    for (p, d) in out.chunks_exact_mut(N).enumerate() {
        let i = ((p / (side * 4)) * side + (p / 2) % side) * N;
        d.copy_from_slice(&src[i..i + N]);
    }
    out
}

fn merge(a: &[f32], mut b: Vec<f32>) -> Vec<f32> {
    for (x, y) in a.iter().zip(b.iter_mut()) {
        *y += *x
    }
    b
}

fn positive(mut src: Vec<f32>) -> Vec<f32> {
    for v in &mut src {
        if *v < 0. {
            *v = 0.
        }
    }
    src
}

fn output(dest: &mut [f32], cls: &[f32], obj: &[f32], boxes: &[f32], points: &[f32]) {
    for i in 0..cls.len() {
        let d = &mut dest[i * 16..(i + 1) * 16];
        d[0] = cls[i];
        d[1] = obj[i];
        d[2..6].copy_from_slice(&boxes[i * 4..i * 4 + 4]);
        d[6..].copy_from_slice(&points[i * 10..i * 10 + 10]);
    }
}

const PIXELS: usize = 192 * 192;
const LOGITS: usize = (24 * 24 + 12 * 12 + 6 * 6) * 16;
static mut RGBA: [u8; PIXELS * 4] = [0; PIXELS * 4];
static mut PRED: [f32; LOGITS] = [0.; LOGITS];

#[no_mangle]
pub extern "C" fn pixels() -> *mut u8 {
    std::ptr::addr_of_mut!(RGBA).cast()
}

#[no_mangle]
pub extern "C" fn landmarks() -> *const f32 {
    // This module has no imports, threads or callbacks. Its two buffers belong to
    // the single worker. Run inference synchronously between copy and read.
    let bytes = unsafe { std::slice::from_raw_parts_mut(pixels(), PIXELS * 4) };
    let out =
        unsafe { std::slice::from_raw_parts_mut(std::ptr::addr_of_mut!(PRED).cast(), LOGITS) };
    let mut input = Vec::with_capacity(PIXELS * 3);
    for px in bytes.chunks_exact(4) {
        input.push(px[2] as f32);
        input.push(px[1] as f32);
        input.push(px[0] as f32);
    }
    bytes.fill(0);
    run(input, out);
    out.as_ptr()
}
