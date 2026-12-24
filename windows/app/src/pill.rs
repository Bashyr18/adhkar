//! The pill: a small floating capsule that keeps the day in view while you work. The app draws it (js/pill.js), in its
//! own fonts, colours and icons; this window floats that picture over your work with smooth edges and a soft shadow,
//! and sets the countdown each second from digits the app drew, so it keeps counting while Adhkār is hidden.
//! Rest the pointer on it to open it; click to keep it open; click a line to go to it; double-click opens Adhkār; drag
//! it anywhere, and it settles back into its place at the top or the corner when it is let go near it; right-click for
//! its options. A fine line under the head fills towards the next prayer. It leaves the screen to a full-screen app.
use std::cell::RefCell;

use base64::Engine;
use serde_json::{json, Value};
use windows::core::PCWSTR;
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Gdi::*;
use windows::Win32::Graphics::Imaging::*;
use windows::Win32::System::Com::*;
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Input::KeyboardAndMouse::*;
use windows::Win32::UI::WindowsAndMessaging::*;

use adhkar_common::{self as ac, h};

use crate::{app, store};

const TICK: usize = 1;
const WM_MOUSELEAVE: u32 = 0x02A3;
const HOVER: usize = 2;
/* the frames, while the grains drift or something moves */
const FRAME: usize = 3;
const LAP: f64 = 2400.0;
const GLIDE: f64 = 340.0;
const REANCHOR: u32 = WM_APP + 41;
const ID_OPEN: usize = 11; const ID_TOP: usize = 12; const ID_CLOSE: usize = 13;

/* a picture in premultiplied BGRA, ready to be composed */
pub(crate) struct Img { pub w: u32, pub h: u32, pub px: Vec<u8> }
pub(crate) struct Pic { src: IWICBitmap, pub w: u32, pub h: u32 }
/* the grains in the glass, as fx.js draws them (islandDust): their ink, a light face or a dark one, and whether they may move */
struct Band { rgb: [f64; 3], light: bool, motion: bool }

struct St {
    hwnd: HWND,
    k: f64,
    /* the pill at rest, the open card with its lines, and the same card without them (for the way between the two) */
    closed: Option<Pic>, open_img: Option<Pic>, shell: Option<Pic>, atlas: Option<Pic>,
    s: f64, margin: f64, cell: f64, colon: f64, cell_h: f64, cd_x: f64, cd_top: f64, ar: bool,
    target: f64, since: f64, asked: bool,
    head: f64,
    rows: Vec<(f64, f64)>, routes: Vec<Option<String>>,
    place: String, hover_open: bool,
    open: bool, pinned: bool, hover: i32, want: bool,
    dragging: bool, moved: bool, grab: POINT, down: POINT, tracking: bool,
    top: bool,
    /* how far open it is (0 the capsule, 1 the card) and how fast that is changing: a spring, so it can turn back midway */
    p: f64, v: f64,
    /* the light on a line: where it is, where it is going, how strong */
    hl: f64, hl_a: f64,
    /* the pointer over the glass (CSS pixels, from the capsule's corner), and how much the grains give way to it */
    at: (f64, f64), part: f64,
    /* a prayer has come in: one lap of light, from this moment */
    lap: f64,
    /* the closed pill's corner on the screen, when it is free; and the glide back to its place */
    home: Option<POINT>, glide: Option<(POINT, f64)>,
    /* a full-screen app is in front of it */
    covered: bool,
    /* stepped aside while a dhikr shows in its place (nudge.rs) */
    hidden: bool,
    /* scaled pictures, kept while the size stays the same */
    cache: [Option<Img>; 3], atlas_cache: Option<(u32, Img)>,
    /* the grains: where their phase stands, when it last moved, and until when a new face keeps them moving */
    band: Option<Band>, phase: f64, last: f64, lively_until: f64, frames: u32,
    motion: bool,
}
thread_local! { static ST: RefCell<Option<St>> = const { RefCell::new(None) }; }
fn with<T>(f: impl FnOnce(&mut St) -> T) -> Option<T> { ST.with(|s| s.borrow_mut().as_mut().map(f)) }

pub struct Pill;

fn factory() -> Option<IWICImagingFactory> { unsafe { CoCreateInstance(&CLSID_WICImagingFactory, None, CLSCTX_INPROC_SERVER).ok() } }
/* a PNG from the page, decoded once */
pub(crate) fn decode(b64: &str) -> Option<Pic> {
    let b64 = b64.split_once(',').map(|x| x.1).unwrap_or(b64);
    let bytes = base64::engine::general_purpose::STANDARD.decode(b64).ok()?;
    unsafe {
        let f = factory()?;
        let st = f.CreateStream().ok()?;
        st.InitializeFromMemory(&bytes).ok()?;
        let dec = f.CreateDecoderFromStream(&st, std::ptr::null(), WICDecodeMetadataCacheOnLoad).ok()?;
        let frame = dec.GetFrame(0).ok()?;
        let conv = f.CreateFormatConverter().ok()?;
        conv.Initialize(&frame, &GUID_WICPixelFormat32bppPBGRA, WICBitmapDitherTypeNone, None, 0.0, WICBitmapPaletteTypeCustom).ok()?;
        let bmp = f.CreateBitmapFromSource(&conv, WICBitmapCacheOnLoad).ok()?;
        let (mut w, mut hh) = (0u32, 0u32);
        bmp.GetSize(&mut w, &mut hh).ok()?;
        Some(Pic { src: bmp, w, h: hh })
    }
}
/* the picture at a given size, smoothly */
pub(crate) fn scaled(p: &Pic, w: u32, hh: u32) -> Option<Img> {
    if w == 0 || hh == 0 { return None; }
    unsafe {
        let f = factory()?;
        let sc = f.CreateBitmapScaler().ok()?;
        sc.Initialize(&p.src, w, hh, WICBitmapInterpolationModeHighQualityCubic).ok()?;
        let mut px = vec![0u8; (w * hh * 4) as usize];
        sc.CopyPixels(std::ptr::null(), w * 4, &mut px).ok()?;
        Some(Img { w, h: hh, px })
    }
}
/* one picture over another, both premultiplied */
#[allow(clippy::too_many_arguments)]
fn over(dst: &mut Img, src: &Img, sx: i32, sy: i32, sw: i32, shh: i32, dx: i32, dy: i32) {
    for y in 0..shh {
        let (yy, ty) = (sy + y, dy + y);
        if yy < 0 || ty < 0 || yy >= src.h as i32 || ty >= dst.h as i32 { continue; }
        for x in 0..sw {
            let (xx, tx) = (sx + x, dx + x);
            if xx < 0 || tx < 0 || xx >= src.w as i32 || tx >= dst.w as i32 { continue; }
            let si = ((yy as u32 * src.w + xx as u32) * 4) as usize;
            let di = ((ty as u32 * dst.w + tx as u32) * 4) as usize;
            let a = src.px[si + 3] as u32;
            if a == 0 { continue; }
            for c in 0..4 { dst.px[di + c] = (src.px[si + c] as u32 + dst.px[di + c] as u32 * (255 - a) / 255).min(255) as u8; }
        }
    }
}
/* a soft light on the line under the pointer, in the app's accent, its corners rounded */
#[allow(clippy::too_many_arguments)]
fn glow(dst: &mut Img, x0: f64, y0: f64, w: f64, hh: f64, r: f64, rgb: [f64; 3], strength: f64) {
    let r = r.min(w / 2.0).min(hh / 2.0);
    for y in y0.floor().max(0.0) as i32..((y0 + hh).ceil() as i32).min(dst.h as i32) {
        for x in x0.floor().max(0.0) as i32..((x0 + w).ceil() as i32).min(dst.w as i32) {
            let (px, py) = (x as f64 + 0.5, y as f64 + 0.5);
            let cx = px.clamp(x0 + r, x0 + w - r);
            let cy = py.clamp(y0 + r, y0 + hh - r);
            let d = ((px - cx).powi(2) + (py - cy).powi(2)).sqrt();
            let cov = (r - d + 0.5).clamp(0.0, 1.0) * (px - x0).clamp(0.0, 1.0) * (x0 + w - px).clamp(0.0, 1.0);
            if cov <= 0.0 { continue; }
            let i = ((y as u32 * dst.w + x as u32) * 4) as usize;
            ink(&mut dst.px[i..i + 4], rgb, strength * cov);
        }
    }
}

/* a colour laid on one pixel, never outside the picture's own shape */
#[inline]
fn ink(p: &mut [u8], rgb: [f64; 3], a: f64) {
    let al = a.min(1.0) * p[3] as f64 / 255.0;
    if al <= 0.0 { return; }
    for (c, v) in [rgb[2], rgb[1], rgb[0]].iter().enumerate() {
        p[c] = (v * al + p[c] as f64 * (1.0 - al)).round().clamp(0.0, 255.0) as u8;
    }
}
/* the light of the wait: a pool that rises under the words as the time goes, a fine line at its foot, a flare where it has
   reached. The same light the phone's island fills with its count. */
#[allow(clippy::too_many_arguments)]
pub(crate) fn pool(put: &mut dyn FnMut(i32, i32, [f64; 3], f64), x0: f64, y0: f64, w: f64, hh: f64, frac: f64, k: f64, rgb: [f64; 3], light: bool, ar: bool, line: bool) {
    let edge = w * frac.clamp(0.0, 1.0);
    if edge <= 0.0 { return; }
    let (wash, flare) = if light { (0.15, 0.2) } else { (0.2, 0.42) };
    let r = hh * 0.6;
    for py in (y0 + hh * 0.4).floor() as i32..(y0 + hh).ceil() as i32 {
        let v = ((py as f64 + 0.5 - y0) / hh).clamp(0.0, 1.0);
        let up = ((v - 0.44) / 0.56).max(0.0);
        for px in x0.floor() as i32..(x0 + w).ceil() as i32 {
            let u = { let u = px as f64 + 0.5 - x0; if ar { w - u } else { u } };
            /* it runs out softly ahead of itself, never as a line across the words */
            let soft = ((edge - u) / (46.0 * k).min(edge)).clamp(0.0, 1.0);
            let mut a = wash * up * up * soft * soft * (3.0 - 2.0 * soft);
            let d = (((u - edge) / r).powi(2) + ((py as f64 + 0.5 - (y0 + hh)) / r).powi(2)).sqrt();
            if d < 1.0 { a += flare * (1.0 - d).powi(2); }
            if a > 0.003 { put(px, py, rgb, a.min(0.8)); }
        }
    }
    if !line { return; }
    let (y, hw, r) = (y0 + hh - 1.0 * k, 0.6 * k, 20.0 * k);
    for py in (y - hw - 1.0).floor() as i32..(y + hw + 1.0).ceil() as i32 {
        let c = (hw + 0.5 - (py as f64 + 0.5 - y).abs()).clamp(0.0, 1.0);
        for px in (x0 + r).floor() as i32..(x0 + w - r).ceil() as i32 {
            let u = { let u = px as f64 + 0.5 - x0; if ar { w - u } else { u } };
            let ends = ((u - r) / (22.0 * k)).min((w - r - u) / (22.0 * k)).clamp(0.0, 1.0);
            let a = if u <= edge { 0.16 + 0.74 * (1.0 - (edge - u) / (70.0 * k)).max(0.0).powi(2) } else { 0.09 * (1.0 - ((u - edge) / (60.0 * k)).min(1.0)) + 0.05 };
            put(px, py, rgb, a * c * ends);
        }
    }
}
/* one lap of light round the edge, when a prayer comes in: a bright head and a tail behind it */
#[allow(clippy::too_many_arguments)]
fn lap(dst: &mut Img, u: f64, x: f64, y: f64, w: f64, hh: f64, r: f64, k: f64, rgb: [f64; 3], ar: bool) {
    let head = u * u * (3.0 - 2.0 * u) * 1.3;
    for i in 0..160 {
        let back = i as f64 / 160.0;
        let f = head - back * 0.3;
        if !(0.0..=1.0).contains(&f) { continue; }
        let (cx, cy) = crate::nudge::along(if ar { -f } else { f }, x, y, w, hh, r);
        let a = (1.0 - back).powi(2) * 0.5;
        let rr = (1.3 + 1.2 * (1.0 - back)) * k;
        for py in (cy - rr).floor().max(0.0) as i32..((cy + rr).ceil() as i32).min(dst.h as i32) {
            for px in (cx - rr).floor().max(0.0) as i32..((cx + rr).ceil() as i32).min(dst.w as i32) {
                let d = ((px as f64 + 0.5 - cx).powi(2) + (py as f64 + 0.5 - cy).powi(2)).sqrt() / rr;
                if d >= 1.0 { continue; }
                let i = ((py as u32 * dst.w + px as u32) * 4) as usize;
                ink(&mut dst.px[i..i + 4], rgb, a * (1.0 - d * d));
            }
        }
    }
}
/* the card at a height between the capsule's and its own: its foot rides up, its middle is left out */
fn cut(src: &Img, foot: u32, hh: u32) -> Img {
    let row = (src.w * 4) as usize;
    let foot = foot.min(src.h).min(hh);
    let mut px = vec![0u8; row * hh as usize];
    for y in 0..hh {
        let sy = if y < hh - foot { y.min(src.h - foot - 1) } else { src.h - (hh - y) };
        let (a, b) = (y as usize * row, sy as usize * row);
        px[a..a + row].copy_from_slice(&src.px[b..b + row]);
    }
    Img { w: src.w, h: hh, px }
}
/* one line of the open card laid on the growing one, coming in */
#[allow(clippy::too_many_arguments)]
fn line(dst: &mut Img, src: &Img, x0: i32, x1: i32, y0: i32, y1: i32, dy: i32, a: f64, below: i32) {
    let a = (a * 256.0) as u32;
    for y in y0.max(0)..y1.min(src.h as i32) {
        let ty = y + dy;
        if ty < 0 || ty >= below.min(dst.h as i32) { continue; }
        for x in x0.max(0)..x1.min(src.w as i32) {
            let si = ((y as u32 * src.w + x as u32) * 4) as usize;
            let di = ((ty as u32 * dst.w + x as u32) * 4) as usize;
            let al = a * dst.px[di + 3] as u32 / 255;
            for c in 0..3 { dst.px[di + c] = ((src.px[si + c] as u32 * al + dst.px[di + c] as u32 * (256 - al)) >> 8) as u8; }
        }
    }
}

/* The grains, seed for seed as fx.js's islandDust: 510 of them, thicker towards the edges and sparse behind the words, a
   few of them stars, one in four in the second ink; brighter where the light has been and where it stands. They drift
   with the phase, and give way to the pointer. */
fn seeds() -> &'static [[f64; 5]] {
    static S: std::sync::OnceLock<Vec<[f64; 5]>> = std::sync::OnceLock::new();
    S.get_or_init(|| {
        let mut seed: u64 = 431;
        let mut rnd = || { seed = seed * 16807 % 2147483647; seed as f64 / 2147483647.0 };
        (0..510).map(|_| {
            let x = rnd();
            let y = rnd();
            let y = if rnd() < 0.24 { y * y * 0.46 } else { 1.0 - y * y * 0.88 };
            [x, y, rnd() * std::f64::consts::TAU, rnd(), rnd()]
        }).collect()
    })
}
#[derive(Clone, Copy)]
pub(crate) struct Dust { pub rgb: [f64; 3], pub light: bool, pub ar: bool, pub phase: f64, pub frac: f64, pub at: (f64, f64), pub part: f64, /* a stir: from where, and how strong now */ pub burst: Option<(f64, f64, f64)> }
/* `w`, `hh` are CSS pixels, `x0`, `y0` where the glass begins, in screen pixels */
pub(crate) fn dust(put: &mut dyn FnMut(i32, i32, [f64; 3], f64), x0: f64, y0: f64, w: f64, hh: f64, k: f64, d: &Dust) {
    let teal = if d.light { [0.0, 111.0, 115.0] } else { [112.0, 227.0, 213.0] };
    let edge = d.frac * w;
    /* a grain, or one arm of a star: a small box, its edges measured */
    let mut fill = |x: f64, y: f64, bw: f64, bh: f64, rgb: [f64; 3], a: f64| {
        let (ax, ay, bx, by) = (x0 + x * k, y0 + y * k, x0 + (x + bw) * k, y0 + (y + bh) * k);
        for py in ay.floor() as i32..by.ceil() as i32 {
            for px in ax.floor() as i32..bx.ceil() as i32 {
                let c = ((px as f64 + 1.0).min(bx) - (px as f64).max(ax)).max(0.0) * ((py as f64 + 1.0).min(by) - (py as f64).max(ay)).max(0.0);
                if c > 0.0 { put(px, py, rgb, a * c); }
            }
        }
    };
    for g in seeds() {
        let (depth, tone) = (g[3], g[4]);
        let a = g[2] + d.phase * (0.5 + depth);
        let (mut x, mut y) = (g[0] * w + a.sin() * 8.0, g[1] * hh + (a * 1.4).cos() * 3.0);
        let lit = x < edge;
        let near = if edge > 0.0 { (1.0 - (x - edge).abs() / 26.0).max(0.0) } else { 0.0 };
        if d.ar { x = w - x; }
        if d.part > 0.0 {
            let (dx, dy) = (x - d.at.0, y - d.at.1);
            let r = (dx * dx + dy * dy).sqrt().max(0.5);
            if r < 38.0 { let f = (1.0 - r / 38.0).powi(2) * 17.0 * d.part; x += dx / r * f; y += dy / r * f * 0.7; }
        }
        let stir = d.burst.map(|b| b.2).unwrap_or(0.0);
        if let Some((bx, by, b)) = d.burst {
            let to = (y - by).atan2(x - bx) + (tone - 0.5) * 1.15;
            let push = b * (0.25 + depth);
            x += to.cos() * push * 42.0;
            y += to.sin() * push * hh * 0.52;
        }
        if x < 0.0 || y < 0.0 || x > w || y > hh { continue; }
        /* they gather along the edges, as deep as the closed pill; thinner at the foot of an open card, where a line of words sits */
        let deep = (hh / 2.0).min(24.0);
        let rim = (1.0 - y / deep).max(1.0 - (hh - y) / (deep - (hh - 2.0 * deep).clamp(0.0, 12.0))).clamp(0.0, 1.0);
        let r = (0.48 + depth * depth * 0.99) * (1.0 + near * 0.48 + stir * 0.27);
        let al = ((if d.light { 0.62 } else { 1.0 }) * (0.1 + rim * rim * 0.67) * (0.5 + 0.5 * tone + near + stir * 0.55 + if lit { 0.55 } else { 0.0 })).min(0.92);
        let rgb = if tone < 0.23 { teal } else { d.rgb };
        fill(x, y, r, r, rgb, al);
        if depth > 0.942 && rim > 0.48 {
            fill(x - r, y + r * 0.32, r * 3.0, r * 0.36, rgb, al);
            fill(x + r * 0.32, y - r, r * 0.36, r * 3.0, rgb, al);
            fill(x - r * 0.9, y - r * 0.9, r * 2.8, r * 2.8, rgb, al * 0.12);
        }
    }
}
/* where the pointer rests, the glass catches a little light */
pub(crate) fn glint(put: &mut dyn FnMut(i32, i32, [f64; 3], f64), cx: f64, cy: f64, k: f64, a: f64, light: bool) {
    let (rx, ry) = (74.0 * k, 34.0 * k);
    for py in (cy - ry) as i32..=(cy + ry) as i32 { for px in (cx - rx) as i32..=(cx + rx) as i32 {
        let d = ((px as f64 + 0.5 - cx) / rx).powi(2) + ((py as f64 + 0.5 - cy) / ry).powi(2);
        if d < 1.0 { put(px, py, [255.0; 3], a * (1.0 - d).powi(2) * if light { 0.5 } else { 0.085 }); }
    } }
}
/* a colour put on the pill's picture, only where the pill is */
fn inks(img: &mut Img) -> impl FnMut(i32, i32, [f64; 3], f64) + '_ {
    move |x, y, rgb, a| {
        if x < 0 || y < 0 || x >= img.w as i32 || y >= img.h as i32 { return; }
        let i = ((y as u32 * img.w + x as u32) * 4) as usize;
        /* the shadow outside the edge is not the glass */
        if img.px[i + 3] < 236 { return; }
        ink(&mut img.px[i..i + 4], rgb, a);
    }
}
fn animated(s: &St) -> bool { s.motion && crate::nudge::animations_on() }
/* is something on its way: the card opening or folding, the light on a line, the grains, the lap, the glide home */
fn moving(s: &St) -> bool {
    let to = if s.open { 1.0 } else { 0.0 };
    s.p != to || s.glide.is_some() || (s.lap > 0.0 && now_ms() - s.lap < LAP) || (s.hl_a - light_to(s)).abs() > 0.004
        || (s.hover >= 0 && (s.hl - s.hover as f64).abs() > 0.01) || (s.part - parting(s)).abs() > 0.02
}
fn light_to(s: &St) -> f64 { if s.hover < 0 || !s.open { 0.0 } else if s.dragging && !s.moved { 0.2 } else { 0.11 } }
fn parting(s: &St) -> f64 { if s.tracking { 1.0 } else { 0.0 } }
/* one step of everything that moves, `dt` in milliseconds */
fn step(s: &mut St, dt: f64) {
    let to = if s.open { 1.0 } else { 0.0 };
    if !animated(s) { s.p = to; s.v = 0.0; s.hl = s.hover.max(0) as f64; s.hl_a = light_to(s); s.part = 0.0; s.lap = 0.0; s.glide = None; return; }
    (s.p, s.v) = spring(s.p, s.v, to, dt);
    let ease = |rate: f64| 1.0 - (-dt / rate).exp();
    if s.hover >= 0 {
        if s.hl_a < 0.01 { s.hl = s.hover as f64; }
        s.hl += (s.hover as f64 - s.hl) * ease(55.0);
        if (s.hl - s.hover as f64).abs() <= 0.01 { s.hl = s.hover as f64; }
    }
    s.hl_a += (light_to(s) - s.hl_a) * ease(70.0);
    if (s.hl_a - light_to(s)).abs() <= 0.004 { s.hl_a = light_to(s); }
    s.part += (parting(s) - s.part) * ease(140.0);
    if (s.part - parting(s)).abs() <= 0.02 { s.part = parting(s); }
    if s.glide.is_some_and(|g| now_ms() - g.1 >= GLIDE) { s.glide = None; }
    if s.lap > 0.0 && now_ms() - s.lap >= LAP { s.lap = 0.0; }
}
/* the spring of the card: quick to answer, a breath past its size, then still; folding, it never dips below the capsule */
fn spring(p: f64, v: f64, to: f64, dt: f64) -> (f64, f64) {
    let (w, z) = if to > p { (15.0, 0.86) } else { (19.0, 1.0) };
    let (mut p, mut v) = (p, v);
    let n = (dt / 4.0).ceil().max(1.0) as u32;
    let h = dt / 1000.0 / n as f64;
    for _ in 0..n { v += (w * w * (to - p) - 2.0 * z * w * v) * h; p += v * h; }
    if p < 0.0 { (p, v) = (0.0, 0.0); }
    if (to - p).abs() < 0.002 && v.abs() < 0.03 { (to, 0.0) } else { (p, v) }
}
/* the grains drift at 25 FPS while the pill is open, hovered, or just changed, and rests at 0 FPS when idle;
   never with motion off in the app or animations off in Windows */
fn lively(s: &St) -> u32 {
    if s.hidden || s.covered { return 0; }
    if moving(s) && animated(s) { return 16; }
    if !s.band.as_ref().is_some_and(|b| b.motion) || !crate::nudge::animations_on() { return 0; }
    if s.open || s.tracking || now_ms() < s.lively_until { 40 } else { 0 }
}
fn frames(s: &mut St) {
    let every = lively(s);
    if every != 0 && every != s.frames {
        if s.frames == 0 { s.last = now_ms(); }
        unsafe { SetTimer(Some(s.hwnd), FRAME, every, None); }
    } else if every == 0 && s.frames != 0 {
        unsafe { let _ = KillTimer(Some(s.hwnd), FRAME); }
    }
    s.frames = every;
}

fn now_ms() -> f64 { std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).map(|d| d.as_millis() as f64).unwrap_or(0.0) }
fn countdown(s: &mut St) -> String {
    if s.target <= 0.0 { return String::new(); }
    let left = s.target - now_ms();
    /* the time has come: the page may be resting while Adhkār is hidden, so wake it to draw what is next */
    if left <= 0.0 { if !s.asked { s.asked = true; ac::later(|| if let Some(a) = app() { a.post("window.Desk&&Desk.pillNow&&Desk.pillNow()") }); } } else { s.asked = false; }
    let t = (left.max(0.0) / 1000.0).ceil() as u64;
    let (hh, m, sec) = (t / 3600, (t % 3600) / 60, t % 60);
    if hh >= 1 { format!("{}:{:02}:{:02}", hh, m, sec) } else { format!("{}:{:02}", m, sec) }
}
/* a film, a game or a presentation that fills this screen: the pill waits behind it */
fn screen_taken(hwnd: HWND) -> bool {
    unsafe {
        let f = GetForegroundWindow();
        if f.is_invalid() || f == hwnd || f == GetShellWindow() { return false; }
        let mut name = [0u16; 32];
        let n = GetClassNameW(f, &mut name) as usize;
        if matches!(String::from_utf16_lossy(&name[..n]).as_str(), "WorkerW" | "Progman" | "XamlExplorerHostIslandWindow" | "MultitaskingViewFrame") { return false; }
        /* a maximised window has its title bar; a full-screen one has not */
        if GetWindowLongW(f, GWL_STYLE) as u32 & WS_CAPTION.0 == WS_CAPTION.0 { return false; }
        let mut r = RECT::default();
        let _ = GetWindowRect(f, &mut r);
        let mut mi = MONITORINFO { cbSize: std::mem::size_of::<MONITORINFO>() as u32, ..Default::default() };
        if !GetMonitorInfoW(MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST), &mut mi).as_bool() { return false; }
        let m = mi.rcMonitor;
        r.left <= m.left && r.top <= m.top && r.right >= m.right && r.bottom >= m.bottom
    }
}
fn tick(s: &mut St) {
    let taken = screen_taken(s.hwnd);
    if taken != s.covered {
        s.covered = taken;
        if !s.hidden { unsafe { let _ = ShowWindow(s.hwnd, if taken { SW_HIDE } else { SW_SHOWNOACTIVATE }); } }
    }
    render(s);
}

fn render(s: &mut St) {
    frames(s);
    if s.hidden || s.covered { return; }
    if !animated(s) { step(s, 0.0); }
    let Some(img) = compose(s, s.p) else { return };
    let at = place(s, img.w as i32, img.h as i32);
    push(s.hwnd, &img, at);
    /* development: every frame to a folder, to be looked at one by one */
    #[cfg(debug_assertions)]
    if let Some(dir) = ac::env("ADHKAR_PILL_DUMP") {
        let mut b = Vec::with_capacity(img.px.len() + 16);
        for v in [img.w, img.h, at.x as u32, at.y as u32] { b.extend_from_slice(&v.to_le_bytes()); }
        b.extend_from_slice(&img.px);
        let _ = std::fs::write(format!("{}/{}.raw", dir, now_ms() as u64), b);
    }
}
/* a face at this screen's scale, kept until the page sends another */
fn face_at(s: &mut St, i: usize) -> Option<()> {
    let pic = [s.closed.as_ref(), s.shell.as_ref().or(s.open_img.as_ref()), s.open_img.as_ref()][i]?;
    let (w, hh) = (((pic.w as f64 / s.s) * s.k).round() as u32, ((pic.h as f64 / s.s) * s.k).round() as u32);
    if s.cache[i].as_ref().is_none_or(|c| (c.w, c.h) != (w, hh)) { s.cache[i] = Some(scaled(pic, w, hh)?); }
    Some(())
}
/* the picture of the pill, `p` of the way open */
fn compose(s: &mut St, p: f64) -> Option<Img> {
    let cd = countdown(s);
    let css = 1.0 / s.s;
    let pic_w = s.closed.as_ref()?.w;
    let copy = |i: &Img| Img { w: i.w, h: i.h, px: i.px.clone() };
    let mut img = if p <= 0.0 { face_at(s, 0)?; copy(s.cache[0].as_ref()?) }
        else if p == 1.0 { face_at(s, 2)?; copy(s.cache[2].as_ref()?) }
        else {
            for i in 0..3 { face_at(s, i)?; }
            let (a, shell, full) = (s.cache[0].as_ref()?, s.cache[1].as_ref()?, s.cache[2].as_ref()?);
            let hh = (a.h as f64 + (full.h as f64 - a.h as f64) * p).round().max(a.h as f64);
            let mut im = cut(shell, ((s.margin + s.head / 2.0) * s.k).round() as u32, hh as u32);
            /* the head stays whole while the foot rides up past it */
            let e = |v: f64| ((s.margin + v) * s.k).round() as i32;
            let (w, foot) = (pic_w as f64 * css - 2.0 * s.margin, hh / s.k - s.margin * 2.0);
            line(&mut im, shell, e(9.0), e(w - 9.0), e(6.0), e(s.head - 6.0), 0, 1.0, e(foot - 5.0));
            /* each line comes in as the card makes room for it, rising the last few pixels */
            for (y, rh) in &s.rows {
                let t = ((foot - y - rh * 0.35) / (rh * 0.75)).clamp(0.0, 1.0);
                if t <= 0.0 { continue; }
                let t = t * t * (3.0 - 2.0 * t);
                line(&mut im, full, e(2.0), e(w - 2.0), e(*y), e(y + rh), ((1.0 - t) * 7.0 * s.k).round() as i32, t, e(foot - 1.5));
            }
            im
        };
    let gold = s.band.as_ref().map(|b| b.rgb).unwrap_or([217.0, 178.0, 111.0]);
    let wcss = pic_w as f64 * css;
    if let Some(b) = s.band.as_ref() {
        let (x0, w, hh) = (s.margin * s.k, wcss - 2.0 * s.margin, img.h as f64 / s.k - 2.0 * s.margin);
        let frac = if s.since > 0.0 && s.target > s.since { ((now_ms() - s.since) / (s.target - s.since)).clamp(0.0, 1.0) } else { 0.0 };
        let mut put = inks(&mut img);
        pool(&mut put, x0, x0, w * s.k, s.head * s.k, frac, s.k, b.rgb, b.light, s.ar, true);
        if s.part > 0.0 { glint(&mut put, x0 + s.at.0 * s.k, x0 + s.at.1 * s.k, s.k, s.part, b.light); }
        dust(&mut put, x0, x0, w, hh, s.k, &Dust { rgb: b.rgb, light: b.light, ar: s.ar, phase: s.phase, frac, at: s.at, part: s.part, burst: None });
    }
    if s.lap > 0.0 {
        let e = s.margin * s.k + 0.8 * s.k;
        let (w, hh) = (img.w as f64 - 2.0 * e, img.h as f64 - 2.0 * e);
        lap(&mut img, ((now_ms() - s.lap) / LAP).clamp(0.0, 1.0), e, e, w, hh, (s.head / 2.0 * s.k).min(hh / 2.0), s.k, gold, s.ar);
    }
    /* the countdown, from the app's own digits, set at the end edge of the head */
    if !cd.is_empty() {
        if let Some(at) = s.atlas.as_ref() {
            let aw = ((at.w as f64 / s.s) * s.k).round() as u32;
            if s.atlas_cache.as_ref().map(|c| c.0) != Some(aw) {
                let ah = ((at.h as f64 / s.s) * s.k).round() as u32;
                if let Some(i) = scaled(at, aw, ah) { s.atlas_cache = Some((aw, i)); }
            }
            if let Some((_, a)) = s.atlas_cache.as_ref() {
                let w: f64 = cd.chars().map(|c| if c == ':' { s.colon } else { s.cell }).sum();
                let mut x = if s.ar { s.cd_x } else { s.cd_x - w };
                for c in cd.chars() {
                    let cw = if c == ':' { s.colon } else { s.cell };
                    let sx = if c == ':' { s.cell * 10.0 } else { (c as u32 - '0' as u32) as f64 * s.cell };
                    over(&mut img, a, (sx * s.k).round() as i32, 0, (cw * s.k).round() as i32, (s.cell_h * s.k).round() as i32, (x * s.k).round() as i32, (s.cd_top * s.k).round() as i32);
                    x += cw;
                }
            }
        }
    }
    /* the line under the pointer, gently lit */
    if p > 0.5 && s.hl_a > 0.0 && !s.rows.is_empty() {
        let i = s.hl.clamp(0.0, (s.rows.len() - 1) as f64);
        let (a, b) = (s.rows[i.floor() as usize], s.rows[i.ceil() as usize]);
        let (ry, rh) = (a.0 + (b.0 - a.0) * i.fract(), a.1 + (b.1 - a.1) * i.fract());
        glow(&mut img, (s.margin + 8.0) * s.k, (s.margin + ry + 2.0) * s.k, (wcss - 2.0 * s.margin - 16.0) * s.k, (rh - 4.0) * s.k, 16.0 * s.k, gold, s.hl_a);
    }
    Some(img)
}

/* where it sits: at the top of the screen like a notch, in the corner, or where it was dropped */
/* The visible capsule starts inside the shadow margin. Work in physical pixels and
   derive the pinned edge from the monitor, never the previous expanded rectangle. */
fn dock(place: &str, wa: RECT, w: i32, hh: i32, k: f64, m: i32) -> Option<(i32, i32)> {
    match place {
        "top" => Some((wa.left + (wa.right - wa.left - w) / 2, wa.top + (6.0 * k).round() as i32 - m)),
        "corner" => {
            let gap = (14.0 * k).round() as i32;
            Some((wa.right - w + m - gap, wa.bottom - hh + m - gap))
        }
        _ => None,
    }
}

/* where a pill dropped here belongs: back at the top or in the corner when it is let go near them, else where it is */
fn settle(wa: RECT, x: i32, y: i32, w: i32, hh: i32, k: f64, m: i32) -> &'static str {
    let near = |p: &str, dx: f64, dy: f64| dock(p, wa, w, hh, k, m).is_some_and(|(a, b)| ((x - a) as f64).abs() < dx * k && ((y - b) as f64).abs() < dy * k);
    if near("top", 90.0, 40.0) { "top" } else if near("corner", 60.0, 60.0) { "corner" } else { "free" }
}
/* a free pill opens downwards, its head staying under the pointer, unless there is no room below it */
fn free_at(home: POINT, wa: RECT, w: i32, hh: i32, closed: i32, full: i32, m: i32) -> (i32, i32) {
    let x = home.x.clamp(wa.left - m, (wa.right - w + m).max(wa.left - m));
    let y = home.y.clamp(wa.top - m, (wa.bottom - closed + m).max(wa.top - m));
    if y + full <= wa.bottom + m { (x, y) } else { (x, (y + closed - hh).max(wa.top - m)) }
}

fn place(s: &mut St, w: i32, hh: i32) -> POINT {
    unsafe {
        let mut r = RECT::default();
        let _ = GetWindowRect(s.hwnd, &mut r);
        let mon = MonitorFromPoint(POINT { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }, MONITOR_DEFAULTTONEAREST);
        let mut mi = MONITORINFO { cbSize: std::mem::size_of::<MONITORINFO>() as u32, ..Default::default() };
        let here = POINT { x: r.left, y: r.top };
        if !GetMonitorInfoW(mon, &mut mi).as_bool() || (s.dragging && s.moved && !s.pinned) { return here; }
        let wa = mi.rcWork;
        let m = (s.margin * s.k).round() as i32;
        let of = |p: &Option<Pic>| p.as_ref().map(|p| ((p.h as f64 / s.s) * s.k).round() as i32).unwrap_or(hh);
        let (x, y) = dock(&s.place, wa, w, hh, s.k, m).unwrap_or_else(|| free_at(s.home.unwrap_or(here), wa, w, hh, of(&s.closed), of(&s.open_img), m));
        /* on its way home it glides, and slows as it arrives */
        if let Some((from, t0)) = s.glide {
            let u = 1.0 - (1.0 - ((now_ms() - t0) / GLIDE).clamp(0.0, 1.0)).powi(3);
            let mid = |a: i32, b: i32| (a as f64 + (b - a) as f64 * u).round() as i32;
            return POINT { x: mid(from.x, x), y: mid(from.y, y) };
        }
        POINT { x, y }
    }
}

/* the drawing surface, kept between frames and grown only when a larger picture comes */
struct Surface { dc: HDC, bmp: HBITMAP, bits: *mut u8, w: u32, h: u32 }
thread_local! { static SURF: RefCell<Option<Surface>> = const { RefCell::new(None) }; }
impl Surface {
    unsafe fn new(w: u32, hh: u32) -> Option<Surface> {
        let dc = CreateCompatibleDC(None);
        let bi = BITMAPINFO { bmiHeader: BITMAPINFOHEADER { biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32, biWidth: w as i32, biHeight: -(hh as i32), biPlanes: 1, biBitCount: 32, biCompression: BI_RGB.0, ..Default::default() }, ..Default::default() };
        let mut bits: *mut std::ffi::c_void = std::ptr::null_mut();
        let Ok(bmp) = CreateDIBSection(Some(dc), &bi, DIB_RGB_COLORS, &mut bits, None, 0) else { let _ = DeleteDC(dc); return None };
        SelectObject(dc, bmp.into());
        Some(Surface { dc, bmp, bits: bits as *mut u8, w, h: hh })
    }
}
impl Drop for Surface { fn drop(&mut self) { unsafe { let _ = DeleteDC(self.dc); let _ = DeleteObject(self.bmp.into()); } } }
/* per-pixel alpha onto the screen: its place, its size and its picture change in one step, so an edge never jumps */
pub(crate) fn push(hwnd: HWND, img: &Img, at: POINT) {
    SURF.with(|c| unsafe {
        let mut c = c.borrow_mut();
        if c.as_ref().is_none_or(|s| s.w < img.w || s.h < img.h) {
            let (w, hh) = c.as_ref().map(|s| (s.w, s.h)).unwrap_or((0, 0));
            *c = Surface::new(w.max(img.w), hh.max(img.h));
        }
        let Some(s) = c.as_ref() else { return };
        let _ = GdiFlush();
        let row = (img.w * 4) as usize;
        for y in 0..img.h as usize { std::ptr::copy_nonoverlapping(img.px.as_ptr().add(y * row), s.bits.add(y * (s.w * 4) as usize), row); }
        let size = SIZE { cx: img.w as i32, cy: img.h as i32 };
        let src = POINT { x: 0, y: 0 };
        let bl = BLENDFUNCTION { BlendOp: AC_SRC_OVER as u8, BlendFlags: 0, SourceConstantAlpha: 255, AlphaFormat: AC_SRC_ALPHA as u8 };
        let _ = UpdateLayeredWindow(hwnd, None, Some(&at), Some(&size), Some(s.dc), Some(&src), COLORREF(0), Some(&bl), ULW_ALPHA);
    });
}

fn row_at(s: &St, y: i32) -> i32 {
    if !s.open || s.p < 0.6 { return -1; }
    let yy = y as f64 / s.k - s.margin;
    s.rows.iter().position(|(ry, rh)| yy >= *ry && yy < ry + rh).map(|i| i as i32).unwrap_or(-1)
}

extern "system" fn wndproc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    let x = (lp.0 & 0xffff) as i16 as i32;
    let y = ((lp.0 >> 16) & 0xffff) as i16 as i32;
    unsafe {
        match msg {
            WM_TIMER if wp.0 == TICK => { with(tick); LRESULT(0) }
            WM_TIMER if wp.0 == FRAME => {
                with(|s| {
                    let t = now_ms();
                    /* fx.js's pace for the band: 0.8 a second, never a leap after a stall */
                    let dt = (t - s.last).clamp(0.0, 100.0);
                    if s.band.as_ref().is_some_and(|b| b.motion) { s.phase += dt / 1000.0 * 0.8; }
                    step(s, dt.min(34.0));
                    s.last = t;
                    render(s);
                });
                LRESULT(0)
            }
            WM_TIMER if wp.0 == HOVER => {
                let _ = KillTimer(Some(hwnd), HOVER);
                with(|s| { if !s.dragging && !s.pinned && s.hover_open && s.open != s.want { s.open = s.want; s.hover = -1; render(s); } });
                LRESULT(0)
            }
            WM_MOUSEMOVE => {
                with(|s| {
                    if !s.tracking {
                        s.tracking = true;
                        let mut t = TRACKMOUSEEVENT { cbSize: std::mem::size_of::<TRACKMOUSEEVENT>() as u32, dwFlags: TME_LEAVE, hwndTrack: hwnd, dwHoverTime: 0 };
                        let _ = TrackMouseEvent(&mut t);
                        /* resting the pointer opens it a moment later */
                        if s.hover_open && !s.dragging { s.want = true; SetTimer(Some(hwnd), HOVER, 260, None); }
                    }
                    if s.dragging {
                        let mut p = POINT::default(); let _ = GetCursorPos(&mut p);
                        let slop = (6.0 * s.k).round() as i32;
                        if (p.x - s.down.x).abs() > slop || (p.y - s.down.y).abs() > slop { s.moved = true; }
                        if s.moved {
                            /* While pinned a gesture cannot silently change Top to Free. */
                            if s.pinned { return; }
                            let _ = SetWindowPos(hwnd, None, p.x - s.grab.x, p.y - s.grab.y, 0, 0, SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE);
                            return;
                        }
                    }
                    s.at = (x as f64 / s.k - s.margin, y as f64 / s.k - s.margin);
                    let hv = row_at(s, y);
                    if hv != s.hover { s.hover = hv; render(s); } else { frames(s); }
                    let _ = SetCursor(Some(LoadCursorW(None, if hv >= 0 { IDC_HAND } else { IDC_ARROW }).unwrap_or_default()));
                });
                LRESULT(0)
            }
            WM_MOUSELEAVE => {
                with(|s| {
                    s.tracking = false;
                    s.hover = -1;
                    render(s);
                    /* leaving closes it, unless a click pinned it open */
                    if s.hover_open && !s.pinned { s.want = false; SetTimer(Some(hwnd), HOVER, 650, None); }
                });
                LRESULT(0)
            }
            WM_LBUTTONDOWN => {
                let _ = KillTimer(Some(hwnd), HOVER);
                with(|s| {
                    s.dragging = true; s.moved = false;
                    let _ = GetCursorPos(&mut s.down);
                    let mut r = RECT::default(); let _ = GetWindowRect(hwnd, &mut r);
                    s.grab = POINT { x: s.down.x - r.left, y: s.down.y - r.top };
                    s.glide = None;
                    frames(s);
                });
                SetCapture(hwnd);
                LRESULT(0)
            }
            WM_CANCELMODE | WM_CAPTURECHANGED => {
                with(|s| {
                    if s.dragging { s.dragging = false; s.moved = false; render(s); }
                });
                DefWindowProcW(hwnd, msg, wp, lp)
            }
            WM_LBUTTONUP => {
                let go = with(|s| -> Option<String> {
                    if !s.dragging { return None; }
                    s.dragging = false;
                    if s.moved {
                        if s.pinned { render(s); return None; }
                        let mut r = RECT::default(); let _ = GetWindowRect(hwnd, &mut r);
                        let m = (s.margin * s.k).round() as i32;
                        let closed = s.closed.as_ref().map(|p| ((p.h as f64 / s.s) * s.k).round() as i32).unwrap_or(r.bottom - r.top);
                        let mut mi = MONITORINFO { cbSize: std::mem::size_of::<MONITORINFO>() as u32, ..Default::default() };
                        let _ = GetMonitorInfoW(MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST), &mut mi);
                        /* let go near its place, it settles back into it; anywhere else it stays where it was dropped */
                        let (w, hh) = (r.right - r.left, r.bottom - r.top);
                        let to = settle(mi.rcWork, r.left, r.top, w, hh, s.k, m);
                        s.home = Some(POINT { x: r.left, y: if r.top + hh > mi.rcWork.bottom + m { r.bottom - closed } else { r.top } });
                        store::set("nextAt", json!([s.home.unwrap().x, s.home.unwrap().y]));
                        s.glide = Some((POINT { x: r.left, y: r.top }, now_ms()));
                        if s.place != to { s.place = to.into(); ac::later(move || if let Some(a) = app() { a.post(&format!("window.Desk&&Desk.pillAt&&Desk.pillAt('{}')", to)) }); }
                        render(s);
                        return None;
                    }
                    let i = row_at(s, y);
                    if i >= 0 { if let Some(r) = s.routes.get(i as usize).cloned().flatten() {
                        /* the app comes forward: the card has done its work */
                        if !r.starts_with("do:") { s.pinned = false; s.open = false; s.want = false; s.hover = -1; render(s); }
                        return Some(r);
                    } }
                    s.pinned = !s.pinned;
                    s.open = s.pinned;
                    s.want = false;
                    s.hover = -1;
                    render(s);
                    None
                }).flatten();
                /* ReleaseCapture synchronously delivers WM_CAPTURECHANGED. Finish the press first. */
                if GetCapture() == hwnd { let _ = ReleaseCapture(); }
                /* "do:" lines are done here and now, over your work; the others open their page */
                if let Some(r) = go { ac::later(move || if let Some(a) = app() {
                    if let Some(d) = r.strip_prefix("do:") { a.post(&format!("window.Desk&&Desk.pillDo&&Desk.pillDo({})", json!(d))); } else { a.bring(); a.route(&r); }
                }); }
                LRESULT(0)
            }
            /* the first of the two clicks held it open: opening Adhkār folds it again */
            WM_LBUTTONDBLCLK => { with(|s| { if s.pinned { s.pinned = false; s.open = false; s.hover = -1; render(s); } }); ac::later(|| if let Some(a) = app() { a.bring() }); LRESULT(0) }
            WM_RBUTTONUP => {
                let (top, ar) = with(|s| (s.top, s.ar)).unwrap_or((false, false));
                let t = |en: &str, a: &str| h(if ar { a } else { en });
                let m = CreatePopupMenu().unwrap();
                let _ = AppendMenuW(m, MF_STRING, ID_OPEN, &t("Open Adhkār", "افتح أذكار"));
                let _ = AppendMenuW(m, if top { MF_STRING | MF_CHECKED } else { MF_STRING }, ID_TOP, &t("Keep on top", "أبقِها في المقدمة"));
                let _ = AppendMenuW(m, MF_SEPARATOR, 0, PCWSTR::null());
                let _ = AppendMenuW(m, MF_STRING, ID_CLOSE, &t("Close the pill", "أغلق الكبسولة"));
                let mut p = POINT::default(); let _ = GetCursorPos(&mut p);
                let _ = SetForegroundWindow(hwnd);
                let id = TrackPopupMenu(m, TPM_RIGHTBUTTON | TPM_RETURNCMD | if ar { TPM_LAYOUTRTL } else { TPM_LEFTALIGN }, p.x, p.y, Some(0), hwnd, None).0 as usize;
                let _ = DestroyMenu(m);
                match id {
                    ID_OPEN => ac::later(|| if let Some(a) = app() { a.bring() }),
                    ID_TOP => { let on = !top; store::set("nextTop", json!(on)); Pill.set_top(on); }
                    ID_CLOSE => { Pill.close(); ac::later(|| if let Some(a) = app() { a.pill_closed() }); }
                    _ => {}
                }
                LRESULT(0)
            }
            WM_MOUSEACTIVATE => LRESULT(MA_NOACTIVATE as isize),
            /* SetWindowPos can deliver DPI changes synchronously inside render. Re-enter
               only after the current placement and its mutable borrow have finished. */
            WM_DPICHANGED | WM_DISPLAYCHANGE | WM_SETTINGCHANGE => {
                let _ = PostMessageW(Some(hwnd), REANCHOR, WPARAM(0), LPARAM(0));
                LRESULT(0)
            }
            REANCHOR => {
                with(|s| {
                    let k = ac::dpi_of(hwnd);
                    if s.k != k { s.k = k; s.cache = [None, None, None]; s.atlas_cache = None; }
                    render(s);
                });
                LRESULT(0)
            }
            _ => DefWindowProcW(hwnd, msg, wp, lp),
        }
    }
}

impl Pill {
    pub fn new(top: bool) -> Option<Pill> {
        unsafe {
            let inst = GetModuleHandleW(None).ok()?;
            let class = h("AdhkarPill");
            let wc = WNDCLASSEXW { cbSize: std::mem::size_of::<WNDCLASSEXW>() as u32, style: CS_DBLCLKS, lpfnWndProc: Some(wndproc), hInstance: inst.into(), hCursor: LoadCursorW(None, IDC_ARROW).unwrap_or_default(), lpszClassName: PCWSTR(class.as_ptr()), ..Default::default() };
            RegisterClassExW(&wc);
            let ex = WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | if top { WS_EX_TOPMOST } else { WINDOW_EX_STYLE(0) };
            /* where it was left, if that is still on a screen; otherwise near the corner */
            let mut wa = RECT::default();
            let _ = SystemParametersInfoW(SPI_GETWORKAREA, 0, Some(&mut wa as *mut RECT as _), SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0));
            let mut at = POINT { x: wa.right - 400, y: wa.bottom - 120 };
            if let Some(v) = store::get("nextAt").and_then(|v| v.as_array().cloned()) {
                if v.len() == 2 {
                    let p = POINT { x: v[0].as_f64().unwrap_or(0.0) as i32, y: v[1].as_f64().unwrap_or(0.0) as i32 };
                    if !MonitorFromPoint(p, MONITOR_DEFAULTTONULL).is_invalid() { at = p; }
                }
            }
            let hwnd = CreateWindowExW(ex, &class, &h(ac::APP_NAME), WS_POPUP, at.x, at.y, 1, 1, None, None, Some(inst.into()), None).ok()?;
            let k = ac::dpi_of(hwnd);
            let open = ac::env("ADHKAR_PILL_OPEN").is_some();
            ST.with(|s| *s.borrow_mut() = Some(St {
                hwnd, k, closed: None, open_img: None, shell: None, atlas: None, s: 2.0, margin: 18.0, cell: 0.0, colon: 0.0, cell_h: 0.0, cd_x: 0.0, cd_top: 0.0, ar: false,
                target: 0.0, since: 0.0, asked: false, head: 48.0, rows: vec![], routes: vec![], place: "top".into(), hover_open: true,
                open, pinned: open, hover: -1, want: false, dragging: false, moved: false, grab: POINT::default(), down: POINT::default(), tracking: false,
                top, hidden: false, cache: [None, None, None], atlas_cache: None,
                p: if open { 1.0 } else { 0.0 }, v: 0.0, hl: 0.0, hl_a: 0.0, at: (0.0, 0.0), part: 0.0, lap: 0.0, home: Some(at), glide: None, covered: false, motion: true,
                band: None, phase: 1.0, last: 0.0, lively_until: 0.0, frames: 0,
            }));
            let _ = ShowWindow(hwnd, SW_SHOWNOACTIVATE);
            SetTimer(Some(hwnd), TICK, 1000, None);
            Some(Pill)
        }
    }
    /* the next time, until the app's own picture arrives */
    pub fn set_target(&self, at: f64) { with(|s| if s.closed.is_none() { s.target = at; }); }
    pub fn set_info(&self, json: &str) {
        let Ok(o) = serde_json::from_str::<Value>(json) else { return };
        if o.get("closed").is_none() { return; }
        let d = |v: &Value, k: &str| v[k].as_f64().unwrap_or(0.0);
        let (Some(ci), Some(oi), Some(ai)) = (o["closed"]["img"].as_str().and_then(decode), o["open"]["img"].as_str().and_then(decode), o["atlas"]["img"].as_str().and_then(decode)) else { return };
        with(|s| {
            s.closed = Some(ci); s.open_img = Some(oi); s.atlas = Some(ai);
            s.shell = o["shell"].as_str().and_then(decode);
            s.cache = [None, None, None]; s.atlas_cache = None;
            s.motion = o["band"]["motion"].as_bool() == Some(true);
            s.head = Some(d(&o, "head")).filter(|v| *v > 0.0).unwrap_or(48.0);
            if let Some(p) = o["place"].as_str().filter(|p| !p.is_empty()) { s.place = p.into(); }
            s.hover_open = o["hover"].as_bool() != Some(false);
            s.s = d(&o, "s"); if s.s <= 0.0 { s.s = 2.0; }
            /* the time it was counting to has just come: one lap of light, and the count begins again */
            let (was, now) = (s.target, now_ms());
            s.target = d(&o, "target"); s.since = d(&o, "since");
            if was > 0.0 && s.target != was && now >= was - 1000.0 && now - was < 180_000.0 { s.lap = now; }
            s.margin = d(&o, "margin");
            let (at, cd) = (&o["atlas"], &o["cd"]);
            s.cell = d(at, "cell"); s.colon = d(at, "colon"); s.cell_h = d(at, "h");
            s.cd_x = d(cd, "x"); s.cd_top = d(cd, "top"); s.ar = cd["ar"].as_bool() == Some(true);
            s.rows.clear(); s.routes.clear();
            for r in o["open"]["rows"].as_array().cloned().unwrap_or_default() {
                s.rows.push((d(&r, "y"), d(&r, "h")));
                s.routes.push(r["route"].as_str().map(String::from));
            }
            let b = &o["band"];
            s.band = b["rgb"].as_array().filter(|v| v.len() == 3).map(|v| Band {
                rgb: [v[0].as_f64().unwrap_or(217.0), v[1].as_f64().unwrap_or(178.0), v[2].as_f64().unwrap_or(111.0)],
                light: b["light"].as_bool() == Some(true),
                motion: b["motion"].as_bool() == Some(true),
            });
            /* a new face: let it settle into view with a few seconds of movement */
            s.lively_until = now_ms() + 6000.0;
            render(s);
        });
    }
    pub fn render(&self) { with(render); }
    pub fn alert(&self) { with(|s| { s.open = true; render(s); }); }
    pub fn set_top(&self, on: bool) {
        with(|s| { s.top = on; unsafe { let _ = SetWindowPos(s.hwnd, Some(if on { HWND_TOPMOST } else { HWND_NOTOPMOST }), 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE); } });
    }
    /* the closed pill as it looks now, where its capsule sits on the screen, its scale and where it lives, for the
       dhikr that grows out of it */
    pub fn face(&self) -> Option<(Img, RECT, f64, String)> {
        with(|s| {
            s.closed.as_ref()?;
            let img = compose(s, 0.0)?;
            let mut r = RECT::default();
            unsafe { let _ = GetWindowRect(s.hwnd, &mut r); }
            let m = (s.margin * s.k).round() as i32;
            /* the window may be the open pill's size: the closed capsule sits at its head */
            let (w, hh) = (img.w as i32 - 2 * m, img.h as i32 - 2 * m);
            let left = r.left + m + ((r.right - r.left - 2 * m) - w) / 2;
            let top = if s.place == "corner" { r.bottom - m - hh } else { r.top + m };
            Some((img, RECT { left, top, right: left + w, bottom: top + hh }, s.k, s.place.clone()))
        }).flatten()
    }
    pub fn step_aside(&self, away: bool) {
        with(|s| {
            s.hidden = away;
            unsafe { let _ = ShowWindow(s.hwnd, if away || s.covered { SW_HIDE } else { SW_SHOWNOACTIVATE }); }
            if !away { s.open = s.pinned; s.p = if s.open { 1.0 } else { 0.0 }; s.v = 0.0; render(s); }
        });
    }
    pub fn close(&self) {
        if let Some(st) = ST.with(|s| s.borrow_mut().take()) { unsafe { let _ = KillTimer(Some(st.hwnd), TICK); let _ = KillTimer(Some(st.hwnd), FRAME); let _ = DestroyWindow(st.hwnd); } }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn the_grains_stay_in_the_glass_and_move_with_their_phase() {
        let (w, h) = (672u32, 168u32);
        let d = |phase| Dust { rgb: [217.0, 178.0, 111.0], light: false, ar: false, phase, frac: 0.4, at: (0.0, 0.0), part: 0.0, burst: None };
        let paint = |px: Vec<u8>, phase| {
            let mut im = Img { w, h, px };
            { let mut put = inks(&mut im); dust(&mut put, 36.0, 36.0, 300.0, 48.0, 2.0, &d(phase)); pool(&mut put, 36.0, 36.0, 600.0, 96.0, 0.4, 2.0, [217.0, 178.0, 111.0], false, false, true); }
            im.px
        };
        /* outside the capsule (transparent, or its shadow) nothing is drawn */
        let clear = vec![0; (w * h * 4) as usize];
        assert_eq!(paint(clear.clone(), 1.0), clear);
        let solid = [16u8, 19, 28, 255].repeat((w * h) as usize);
        let (a, b) = (paint(solid.clone(), 1.0), paint(solid.clone(), 2.5));
        assert_ne!(a, solid);
        assert_ne!(a, b);
        assert!(a.chunks(4).all(|p| p[3] == 255));
    }
    #[test]
    fn expansion_preserves_visible_edge_across_monitors() {
        for left in [-1920, 0, 2560] {
            for k in [1.0_f64, 1.25, 1.5, 2.0] {
                let wa = RECT { left, top: -400, right: left + 1920, bottom: 680 };
                let m = (18.0 * k).round() as i32;
                for (w, h) in [(336, 84), (336, 198), (376, 338), (336, 84)] {
                    let (x, y) = dock("top", wa, w, h, k, m).unwrap();
                    assert_eq!(x + w / 2, left + 960);
                    assert_eq!(y + m, wa.top + (6.0 * k).round() as i32);
                    let (_, y) = dock("corner", wa, w, h, k, m).unwrap();
                    assert_eq!(y + h - m, wa.bottom - (14.0 * k).round() as i32);
                    assert!(dock("free", wa, w, h, k, m).is_none());
                }
            }
        }
    }
    #[test]
    fn the_card_opens_and_folds_without_leaving_its_bounds() {
        let (mut p, mut v, mut most, mut n) = (0.0, 0.0, 0.0f64, 0);
        while (p, v) != (1.0, 0.0) { (p, v) = spring(p, v, 1.0, 16.0); most = most.max(p); n += 1; assert!(n < 60); }
        assert!(most < 1.02);
        n = 0;
        while (p, v) != (0.0, 0.0) { (p, v) = spring(p, v, 0.0, 16.0); assert!(p >= 0.0); n += 1; assert!(n < 60); }
        /* turned back midway, it goes on from where it was */
        (p, v) = (0.0, 0.0);
        for _ in 0..8 { (p, v) = spring(p, v, 1.0, 16.0); }
        let (q, _) = spring(p, v, 0.0, 16.0);
        assert!((q - p).abs() < 0.2);
    }
    #[test]
    fn a_growing_card_keeps_its_head_and_its_foot() {
        let mut card = Img { w: 1, h: 100, px: vec![] };
        for y in 0..100u8 { card.px.extend([y, y, y, 255]); }
        for hh in [40u32, 70, 100, 103] {
            let c = cut(&card, 20, hh);
            assert_eq!((c.h, c.px[0], c.px[(hh as usize - 1) * 4]), (hh, 0, 99));
            assert_eq!(c.px[(hh as usize - 20) * 4], 80);
        }
    }
    #[test]
    fn a_dropped_pill_settles_where_it_belongs() {
        let wa = RECT { left: 0, top: 0, right: 1920, bottom: 1040 };
        let (w, hh, m) = (336, 84, 18);
        let (tx, ty) = dock("top", wa, w, hh, 1.0, m).unwrap();
        let (cx, cy) = dock("corner", wa, w, hh, 1.0, m).unwrap();
        assert_eq!(settle(wa, tx + 60, ty + 30, w, hh, 1.0, m), "top");
        assert_eq!(settle(wa, cx - 40, cy - 50, w, hh, 1.0, m), "corner");
        assert_eq!(settle(wa, 400, 400, w, hh, 1.0, m), "free");
        /* free, it opens down with its head still; at the foot of the screen it opens up from where it sits */
        assert_eq!(free_at(POINT { x: 400, y: 300 }, wa, w, 300, hh, 338, m), (400, 300));
        assert_eq!(free_at(POINT { x: 400, y: 900 }, wa, w, 300, hh, 338, m), (400, 900 + hh - 300));
        assert_eq!(free_at(POINT { x: 400, y: 900 }, wa, w, hh, hh, 338, m), (400, 900));
    }
}
