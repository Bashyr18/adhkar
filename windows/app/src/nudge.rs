//! The dhikr over your work: when the on-screen dhikr is due while Adhkār is out of sight, the pill steps aside and
//! this window grows out of its place, lit in one of five ways, shows the dhikr, and settles back into the pill.
//!   Nūr      a comet of light circles the edge, then rests as a soft edge
//!   Misbaḥa  thirty-three beads light one by one around it, like a tasbīḥ in the hand
//!   Nafas    a light breathes behind it, and the words come into focus
//!   Qalam    a point of light writes the Arabic from right to left, then draws the edge
//!   Ufuq     a horizon rises inside it, in the colour of the hour
//! The words are drawn by the page in the app's own fonts (js/pill.js, A.paintNudge) as white shapes; this window
//! colours and lights them, so it works while the page sleeps. Click to count it (it joins the Tracker), × to let it
//! go, rest the pointer on it to keep it, turn the wheel over it for another dhikr before you begin. No sound. With Windows animations off it shows a still glow.
use std::cell::RefCell;
use std::time::Instant;

use serde_json::Value;
use windows::core::PCWSTR;
use windows::Win32::Foundation::*;
use windows::Win32::Graphics::Gdi::*;
use windows::Win32::System::LibraryLoader::GetModuleHandleW;
use windows::Win32::UI::Input::KeyboardAndMouse::*;
use windows::Win32::UI::Shell::*;
use windows::Win32::UI::WindowsAndMessaging::*;

use adhkar_common::{self as ac, h};

use crate::pill::{self, Img, Pic};

/* the open capsule, in CSS pixels, and the room around it for its light: a slim one, as wide as its words need, between
   the pill's own width and OW */
const OW: f64 = 352.0;
const NARROW: f64 = 300.0;
const OH: f64 = 60.0;
const OR: f64 = 30.0;
const PAD_S: f64 = 26.0; /* the words' side */
const PAD_E: f64 = 10.0; /* the count's side */
const RING: f64 = 40.0;
const CORNER: f64 = 8.0; /* where × sits, on the curve */
const M: f64 = 40.0;
const HOLD: f64 = 12_000.0;
const FRAME: usize = 1;
const WM_MOUSELEAVE: u32 = 0x02A3;
const ID_TRACKER: usize = 21;
const ID_PAUSE: usize = 22;
const ID_OPEN: usize = 23;

#[derive(Clone, Copy)]
struct Rgb(f32, f32, f32);
fn hex(s: &str) -> Option<Rgb> {
    let s = s.trim();
    if let Some(x) = s.strip_prefix('#') {
        let v = |i: usize, n: usize| u8::from_str_radix(&x[i..i + n], 16).ok().map(|b| if n == 1 { b * 17 } else { b } as f32 / 255.0);
        return match x.len() { 3 => Some(Rgb(v(0, 1)?, v(1, 1)?, v(2, 1)?)), 6 | 8 => Some(Rgb(v(0, 2)?, v(2, 2)?, v(4, 2)?)), _ => None };
    }
    let inner = s.split_once('(')?.1.trim_end_matches(')');
    let n: Vec<f32> = inner.split([',', ' ', '/']).filter(|t| !t.is_empty()).filter_map(|t| t.trim().parse().ok()).collect();
    if n.len() >= 3 { Some(Rgb(n[0] / 255.0, n[1] / 255.0, n[2] / 255.0)) } else { None }
}
fn mix(a: Rgb, b: Rgb, t: f32) -> Rgb { Rgb(a.0 + (b.0 - a.0) * t, a.1 + (b.1 - a.1) * t, a.2 + (b.2 - a.2) * t) }

/* a white shape from the page, kept as coverage at the current scale */
/* `up`: rows above, and as many below, for the marks around the line, which the layout does not count */
struct Mask { w: i32, h: i32, up: i32, a: Vec<u8> }
impl Mask { fn tall(&self) -> f64 { (self.h - 2 * self.up) as f64 } }
fn mask_of(p: &Pic, css_w: f64, css_h: f64, k: f64) -> Option<Mask> {
    let (w, hh) = ((css_w * k).round().max(1.0) as u32, (css_h * k).round().max(1.0) as u32);
    let img = pill::scaled(p, w, hh)?;
    Some(Mask { w: w as i32, h: hh as i32, up: 0, a: img.px.chunks(4).map(|c| c[3]).collect() })
}
/* a soft copy, for words that come into focus */
fn blurred(m: &Mask, r: i32) -> Mask {
    let (w, hh) = (m.w as usize, m.h as usize);
    let mut a: Vec<f32> = m.a.iter().map(|&v| v as f32).collect();
    let mut tmp = vec![0f32; a.len()];
    for _ in 0..3 {
        for y in 0..hh { for x in 0..w {
            let (x0, x1) = (x.saturating_sub(r as usize), (x + r as usize).min(w - 1));
            tmp[y * w + x] = (x0..=x1).map(|i| a[y * w + i]).sum::<f32>() / (x1 - x0 + 1) as f32;
        } }
        for y in 0..hh { for x in 0..w {
            let (y0, y1) = (y.saturating_sub(r as usize), (y + r as usize).min(hh - 1));
            a[y * w + x] = (y0..=y1).map(|i| tmp[i * w + x]).sum::<f32>() / (y1 - y0 + 1) as f32;
        } }
    }
    Mask { w: m.w, h: m.h, up: m.up, a: a.into_iter().map(|v| v.min(255.0) as u8).collect() }
}

struct PhraseArt { id: String, up: f64, ar: (Pic, f64, f64), tr: Option<(Pic, f64, f64)>, en: Option<(Pic, f64, f64)> }
struct Art {
    dark: bool, ar: bool,
    bg: Rgb, bg2: Rgb, t1: Rgb, t2: Rgb, accent: Rgb, accent2: Rgb,
    phrases: Vec<PhraseArt>,
    today: (Pic, f64, f64), count: (Pic, f64, f64), of33: Option<(Pic, f64, f64)>,
    digits: (Pic, f64, f64), cell: f64, colon: f64,
}
fn pic3(v: &Value) -> Option<(Pic, f64, f64)> { Some((pill::decode(v["img"].as_str()?)?, v["w"].as_f64()?, v["h"].as_f64()?)) }

/* the shapes of one dhikr at this scale */
struct Words { ar: Mask, tr: Option<Mask>, en: Option<Mask>, ar_soft: Option<Mask>, tr_soft: Option<Mask>, today: Mask, count: Mask, of33: Option<Mask>, digits: Mask, cell: f64, colon: f64 }
impl Words {
    fn wide(&self, k: f64) -> f64 {
        let line = self.tr.as_ref().map(|t| t.w).unwrap_or(0) as f64 + self.en.as_ref().map(|e| e.w as f64 + 2.0 * k).unwrap_or(0.0);
        ((self.ar.w as f64).max(line) + (PAD_S + 14.0 + RING + PAD_E) * k).clamp(NARROW * k, OW * k)
    }
}

#[derive(Clone, Copy, PartialEq)]
enum Style { Nur, Misbaha, Nafas, Qalam, Ufuq }
fn style_of(s: &str) -> Style { match s { "nur" => Style::Nur, "nafas" => Style::Nafas, "qalam" => Style::Qalam, "ufuq" => Style::Ufuq, _ => Style::Misbaha } }

struct Show {
    style: Style, gentle: bool, still: bool,
    l: Rgb, l2: Rgb,
    words: Words, id: String,
    face: Option<Img>, from: (f64, f64, f64), /* the pill's capsule: width, height, radius, in pixels */
    anchor: String,
    t0: Instant, last: Instant, t: f64, held: f64, closing: Option<f64>, counted: Option<f64>,
    hover: bool, on_x: bool, on_ring: bool, tracking: bool,
    today: u64,
    /* "pace me": a round of thirty-three at the dhikr's own pace, counted on the fingers while the beads keep time */
    rep: f64, pace: Option<Pace>,
    /* the first click begins that round (the default), and later ones pause it and carry on; off, a click counts one */
    auto: bool,
    last_sig: Option<(bool, i64, bool, bool)>, calm: bool,
    /* when the count last changed, so it can roll; another dhikr chosen with the wheel: when, the words before, which way */
    /* the light that fills with the count; the pointer (CSS pixels) and how much the grains give way to it; the last stir:
       when, where from, how strong */
    fill: f64, at: (f64, f64), part: f64, burst: Option<(f64, f64, f64, f64)>,
    ticked: f64, swap: Option<(f64, Words, f64)>, wheel: i32,
}
impl Show {
    /* the capsule's width now: it follows its words from one dhikr to the next */
    fn wide(&self, k: f64) -> f64 {
        let to = self.words.wide(k);
        match self.swap.as_ref() {
            Some((t0, old, _)) if !self.still => { let a = old.wide(k); a + (to - a) * out_cubic(ramp(self.t, *t0, SWAP)) }
            _ => to,
        }
    }
}
const ROLL: f64 = 220.0;
const SWAP: f64 = 260.0;
#[derive(Clone, Copy)]
struct Pace { from: f64, before: f64, paused: bool, done: u32, finished: Option<f64> }
const ROUND: u32 = 33;
impl Pace {
    fn elapsed(&self, t: f64) -> f64 { self.before + if self.paused { 0.0 } else { t - self.from } }
}
struct St { hwnd: HWND, k: f64, w: i32, hh: i32, art: Option<Art>, show: Option<Show>, geo: Option<Geo> }
thread_local! { static ST: RefCell<Option<St>> = const { RefCell::new(None) }; }
fn with<T>(f: impl FnOnce(&mut St) -> T) -> Option<T> { ST.with(|s| s.borrow_mut().as_mut().map(f)) }

/* ---------- easing ---------- */
fn clamp01(x: f64) -> f64 { x.clamp(0.0, 1.0) }
fn in_out(x: f64) -> f64 { let x = clamp01(x); if x < 0.5 { 4.0 * x * x * x } else { 1.0 - (-2.0 * x + 2.0).powi(3) / 2.0 } }
fn out_cubic(x: f64) -> f64 { 1.0 - (1.0 - clamp01(x)).powi(3) }
fn ramp(t: f64, a: f64, d: f64) -> f64 { clamp01((t - a) / d) }
/* a soft spring from rest (ms): no jolt at the start, a 2% settle at the end */
fn spring(ms: f64) -> f64 {
    if ms <= 0.0 { return 0.0; }
    let (z, w) = (0.78f64, 9.0f64);
    let s = ms / 1000.0;
    let wd = w * (1.0 - z * z).sqrt();
    1.0 - (-z * w * s).exp() * ((wd * s).cos() + z * w / wd * (wd * s).sin())
}
/* the size: chosen, or fitted to the screen it opens on (in logical pixels) */
fn scale_for(size: &str, near: Option<RECT>, k: f64) -> f64 {
    match size {
        "small" => 0.85,
        "regular" => 1.0,
        "large" => 1.15,
        _ => unsafe {
            let pt = near.map(|r| POINT { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }).unwrap_or_default();
            let mon = MonitorFromPoint(pt, MONITOR_DEFAULTTOPRIMARY);
            let mut mi = MONITORINFO { cbSize: std::mem::size_of::<MONITORINFO>() as u32, ..Default::default() };
            let _ = GetMonitorInfoW(mon, &mut mi);
            let lw = (mi.rcWork.right - mi.rcWork.left) as f64 / k.max(1.0);
            if lw < 1440.0 { 0.9 } else if lw >= 2400.0 { 1.1 } else { 1.0 }
        },
    }
}
fn smooth(e0: f64, e1: f64, x: f64) -> f64 { let t = clamp01((x - e0) / (e1 - e0)); t * t * (3.0 - 2.0 * t) }

/* ---------- the timeline of each style, in milliseconds from its arrival ---------- */
fn lap(g: bool) -> f64 { if g { 3200.0 } else { 1900.0 } }
fn laps(g: bool) -> f64 { if g { 1.0 } else { 2.0 } }
fn bead_step(g: bool) -> f64 { if g { 95.0 } else { 68.0 } }
fn bead_on(g: bool) -> f64 { if g { 1400.0 } else { 520.0 } }
fn write_ms(g: bool) -> f64 { if g { 3000.0 } else { 2300.0 } }
fn breaths(g: bool) -> f64 { if g { 1.0 } else { 2.0 } }
/* when the light has finished arriving and the dhikr simply waits */
fn settled(s: &Show) -> f64 {
    let g = s.gentle;
    match s.style {
        Style::Nur => 300.0 + lap(g) * laps(g) + 600.0,
        Style::Misbaha => 650.0 + 33.0 * bead_step(g) + bead_on(g) + 400.0,
        Style::Nafas => 3400.0 * breaths(g),
        Style::Qalam => 700.0 + write_ms(g) + 1600.0,
        Style::Ufuq => 500.0 + 3600.0,
    }
}
/* how far the words have come in: (arabic, transliteration) */
fn words_in(s: &Show, t: f64) -> (f64, f64) {
    match s.style {
        Style::Nur => { let a = ramp(t, 420.0, 480.0); (a, a) }
        Style::Misbaha => { let a = ramp(t, 420.0, 480.0); (a, a) }
        Style::Nafas => (ramp(t, 380.0, 1500.0), ramp(t, 850.0, 1500.0)),
        Style::Qalam => (1.0, ramp(t, 700.0 + write_ms(s.gentle), 700.0)),
        Style::Ufuq => { let a = ramp(t, 1100.0, 600.0); (a, a) }
    }
}

/* ---------- drawing ---------- */
struct Canvas<'a> { px: &'a mut [u8], w: i32, h: i32 }
impl Canvas<'_> {
    #[inline]
    fn put(&mut self, x: i32, y: i32, c: Rgb, a: f32) {
        if a <= 0.002 || x < 0 || y < 0 || x >= self.w || y >= self.h { return; }
        let a = a.min(1.0);
        let i = ((y * self.w + x) * 4) as usize;
        let ia = 1.0 - a;
        let p = &mut self.px[i..i + 4];
        p[0] = (c.2 * a * 255.0 + p[0] as f32 * ia).min(255.0) as u8;
        p[1] = (c.1 * a * 255.0 + p[1] as f32 * ia).min(255.0) as u8;
        p[2] = (c.0 * a * 255.0 + p[2] as f32 * ia).min(255.0) as u8;
        p[3] = (a * 255.0 + p[3] as f32 * ia).min(255.0) as u8;
    }
    /* a shape, tinted, with its own opacity; `reveal` lets only part of it show (Qalam's pen) */
    fn mask(&mut self, m: &Mask, x0: f64, y0: f64, c: Rgb, op: f32, reveal: Option<&dyn Fn(f64) -> f32>) {
        if op <= 0.002 { return; }
        let (x0, y0) = (x0.round() as i32, y0.round() as i32 - m.up);
        for y in 0..m.h { for x in 0..m.w {
            let v = m.a[(y * m.w + x) as usize];
            if v == 0 { continue; }
            let r = reveal.map(|f| f(x as f64 / m.w as f64)).unwrap_or(1.0);
            self.put(x0 + x, y0 + y, c, v as f32 / 255.0 * op * r);
        } }
    }
    /* an image stretched to a larger capsule: its corners kept, its middle drawn out (the pill's face, opening) */
    #[allow(clippy::too_many_arguments)]
    fn img_slice(&mut self, im: &Img, x0: f64, y0: f64, dw: f64, dh: f64, ey_band: f64, op: f32) {
        if op <= 0.002 || im.w == 0 || im.h == 0 { return; }
        let (iw, ih) = (im.w as f64, im.h as f64);
        let (dw, dh) = (dw.max(iw), dh.max(ih));
        let (xa, ya) = (x0.round() as i32, y0.round() as i32);
        /* edges ride the growing edges; the middle (the pill's words) stays whole at the centre; between them, the capsule beneath */
        let (tw, th) = (dw.round() as i32, dh.round() as i32);
        let (ex, ey) = (iw as i32 / 2, (ey_band.min(ih / 2.0)) as i32);
        let map = |d: i32, full: i32, src: i32, band: i32| -> Option<usize> {
            if d < band { return Some(d as usize); }
            if d >= full - band { return Some((d - (full - src)) as usize).filter(|v| *v < src as usize); }
            let c = d - (full - src) / 2;
            if c >= band && c < src - band { Some(c as usize) } else { None }
        };
        for y in 0..th {
            let ty = ya + y;
            if ty < 0 || ty >= self.h { continue; }
            /* between the edge and the words: the shadow and the sides carry on, the inside is the capsule beneath */
            let (sy, gap) = match map(y, th, ih as i32, ey) { Some(v) => (v, false), None => ((if y < th / 2 { ey - 1 } else { ih as i32 - ey }).max(0) as usize, true) };
            let edge_row = gap || (sy as i32) < ey || (sy as i32) >= ih as i32 - ey;
            for x in 0..tw {
                let tx = xa + x;
                if tx < 0 || tx >= self.w { continue; }
                /* the border and shadow run on unbroken across the middle; the words never stretch */
                let Some(sx) = map(x, tw, iw as i32, ex).or(if edge_row { Some(ex as usize) } else { None }) else { continue };
                let si = (sy * im.w as usize + sx) * 4;
                if gap && im.px[si + 3] >= 250 { continue; }
                let a = im.px[si + 3] as f32 / 255.0 * op;
                if a <= 0.002 { continue; }
                let di = ((ty * self.w + tx) * 4) as usize;
                for c in 0..4 { self.px[di + c] = (im.px[si + c] as f32 * op + self.px[di + c] as f32 * (1.0 - a)).min(255.0) as u8; }
            }
        }
    }
    /* a round dot of light */
    #[allow(clippy::too_many_arguments)]
    fn dot(&mut self, cx: f64, cy: f64, r: f64, c: Rgb, a: f32, halo: f64, ha: f32) {
        let rr = (r + halo * 2.5).ceil() as i32;
        for y in (cy as i32 - rr)..=(cy as i32 + rr) { for x in (cx as i32 - rr)..=(cx as i32 + rr) {
            let d = ((x as f64 + 0.5 - cx).powi(2) + (y as f64 + 0.5 - cy).powi(2)).sqrt();
            let core = clamp01(r - d + 0.5) as f32 * a;
            let glow = if halo > 0.0 { (-(d - r).max(0.0).powi(2) / (2.0 * halo * halo)).exp() as f32 * ha } else { 0.0 };
            self.put(x, y, c, core.max(glow));
        } }
    }
}

/* the signed distance to a rounded rectangle: negative inside */
#[inline]
fn sdf(px: f64, py: f64, cx: f64, cy: f64, hw: f64, hh: f64, r: f64) -> f64 {
    let qx = (px - cx).abs() - (hw - r);
    let qy = (py - cy).abs() - (hh - r);
    (qx.max(0.0).powi(2) + qy.max(0.0).powi(2)).sqrt() + qx.max(qy).min(0.0) - r
}
/* where a point lies along the edge, 0..1 clockwise from the top of the left corner's end */
fn perim(px: f64, py: f64, x: f64, y: f64, w: f64, hh: f64, r: f64) -> f64 {
    use std::f64::consts::FRAC_PI_2;
    let (ls, lv, arc) = (w - 2.0 * r, hh - 2.0 * r, FRAC_PI_2 * r);
    let total = 2.0 * ls + 2.0 * lv + 4.0 * arc;
    let (cx0, cx1, cy0, cy1) = (x + r, x + w - r, y + r, y + hh - r);
    let ang = |cx: f64, cy: f64, base: f64| { let a = (py - cy).atan2(px - cx); let mut d = a - base; while d < 0.0 { d += std::f64::consts::TAU; } d.min(FRAC_PI_2) * r };
    let u = if px >= cx0 && px <= cx1 && py < y + hh / 2.0 { px - cx0 }
        else if px > cx1 && py < cy0 { ls + ang(cx1, cy0, -FRAC_PI_2) }
        else if px > cx1 && py <= cy1 { ls + arc + (py - cy0) }
        else if px > cx1 { ls + arc + lv + ang(cx1, cy1, 0.0) }
        else if px >= cx0 && px <= cx1 { ls + 2.0 * arc + lv + (cx1 - px) }
        else if py > cy1 { 2.0 * ls + 2.0 * arc + lv + ang(cx0, cy1, FRAC_PI_2) }
        else if py >= cy0 { 2.0 * ls + 3.0 * arc + lv + (cy1 - py) }
        else { 2.0 * ls + 3.0 * arc + 2.0 * lv + ang(cx0, cy0, std::f64::consts::PI) };
    (u / total).rem_euclid(1.0)
}
/* the point at a fraction of the edge, from the top centre, clockwise (the beads) */
pub(crate) fn along(f: f64, x: f64, y: f64, w: f64, hh: f64, r: f64) -> (f64, f64) {
    use std::f64::consts::FRAC_PI_2;
    let (ls, lv, arc) = (w - 2.0 * r, hh - 2.0 * r, FRAC_PI_2 * r);
    let total = 2.0 * ls + 2.0 * lv + 4.0 * arc;
    let mut u = (f.rem_euclid(1.0) * total + ls / 2.0) % total;
    let arc_at = |cx: f64, cy: f64, a0: f64, u: f64| { let a = a0 + u / r; (cx + r * a.cos(), cy + r * a.sin()) };
    if u < ls { return (x + r + u, y); } u -= ls;
    if u < arc { return arc_at(x + w - r, y + r, -FRAC_PI_2, u); } u -= arc;
    if u < lv { return (x + w, y + r + u); } u -= lv;
    if u < arc { return arc_at(x + w - r, y + hh - r, 0.0, u); } u -= arc;
    if u < ls { return (x + w - r - u, y + hh); } u -= ls;
    if u < arc { return arc_at(x + r, y + hh - r, FRAC_PI_2, u); } u -= arc;
    if u < lv { return (x, y + hh - r - u); } u -= lv;
    arc_at(x + r, y + r, std::f64::consts::PI, u)
}

/* Nūr's comet: how bright the edge is at a fraction of the way round behind its head */
fn comet(f: f64) -> (f32, f32) {
    /* (brightness, whiteness) along the conic: dark to 64%, soft to 80%, full at 92%, a white head at 97.5% */
    let f = f as f32;
    if f < 0.64 { (0.0, 0.0) } else if f < 0.80 { ((f - 0.64) / 0.16 * 0.35, 0.0) } else if f < 0.92 { (0.35 + (f - 0.80) / 0.12 * 0.65, 0.0) }
    else if f < 0.975 { (1.0, (f - 0.92) / 0.055) } else if f < 0.985 { (1.0 - (f - 0.975) / 0.01, 1.0) } else { (0.0, 0.0) }
}

/* a Gaussian falloff by distance, looked up in quarter pixels instead of computed for every pixel */
struct Lut { v: Vec<f32> }
impl Lut {
    fn new(sigma: f64, reach: f64) -> Lut {
        let n = (reach * 4.0).ceil() as usize + 2;
        /* it is gone by the end of its reach, so a wide light has no rim */
        let end = (-(reach * reach) / (2.0 * sigma * sigma)).exp();
        Lut { v: (0..n).map(|i| { let d = i as f64 / 4.0; (((-(d * d) / (2.0 * sigma * sigma)).exp() - end) / (1.0 - end)).max(0.0) as f32 }).collect() }
    }
    #[inline]
    fn at(&self, d: f32) -> f32 { if d <= 0.0 { 1.0 } else { let i = (d * 4.0) as usize; if i < self.v.len() { self.v[i] } else { 0.0 } } }
}

/* the still parts of a frame for one shape and size: its shadow, its fill and its fine edge, with the distance of
   every pixel from the edge kept for the light; made again only while the shape is changing */
struct Geo {
    key: [i64; 7],
    d: Vec<f32>,
    ang: Vec<f32>,
    base: Vec<u8>,
    band: Vec<(u32, f32, f32, f32)>,
    inside: Vec<u32>,
}
#[allow(clippy::too_many_arguments)]
fn geo(prev: Option<Geo>, w: i32, hh: i32, k: f64, cx: f64, cy: f64, sw: f64, sh: f64, sr: f64, shade: f32, art: &Art, glow: Rgb, need_ang: bool) -> Geo {
    let q = |v: f64| (v * 64.0).round() as i64;
    let key = [q(cx), q(cy), q(sw), q(sh), q(sr), (shade * 255.0) as i64, need_ang as i64 + 2 * art.dark as i64];
    if let Some(g) = prev { if g.key == key { return g; } }
    let n = (w * hh) as usize;
    let mut d = vec![f32::INFINITY; n];
    let mut ang = if need_ang { vec![0f32; n] } else { vec![] };
    let mut base = vec![0u8; n * 4];
    let mut band = vec![];
    let mut inside = vec![];
    let m = M * k;
    let near = Lut::new(2.2 * k, m + 8.0 * k);
    let far = Lut::new(12.0 * k, m + 8.0 * k);
    let line = if art.dark { (mix(glow, art.t1, 0.4), 0.26f32) } else { (glow, 0.4f32) };
    let top = if art.dark { mix(art.bg, Rgb(0.42, 0.47, 0.6), 0.16) } else { Rgb(1.0, 1.0, 1.0) };
    let (near_a, far_a) = if art.dark { (0.36f32 * shade, 0.24f32 * shade) } else { (0.16f32 * shade, 0.11f32 * shade) };
    let (x0, y0) = (cx - sw / 2.0, cy - sh / 2.0);
    let (bx0, bx1) = (((x0 - m).floor() as i32).max(0), ((x0 + sw + m).ceil() as i32).min(w));
    let (by0, by1) = (((y0 - m).floor() as i32).max(0), ((y0 + sh + m).ceil() as i32).min(hh));
    {
        let mut cv = Canvas { px: &mut base, w, h: hh };
        for y in by0..by1 {
            for x in bx0..bx1 {
                let (fx, fy) = (x as f64 + 0.5, y as f64 + 0.5);
                let dd = sdf(fx, fy, cx, cy, sw / 2.0, sh / 2.0, sr);
                let i = (y * w + x) as usize;
                d[i] = dd as f32;
                if need_ang { ang[i] = (fx - cx).atan2(-(fy - cy)).to_degrees() as f32; }
                /* the shadow, only outside the capsule (it is opaque), never with a gap beneath it */
                if dd > -1.0 {
                    let dn = sdf(fx, fy - 1.2 * k, cx, cy, sw / 2.0, sh / 2.0, sr) as f32;
                    let df = sdf(fx, fy - 7.0 * k, cx, cy, sw / 2.0, sh / 2.0, sr) as f32;
                    let a = 1.0 - (1.0 - near.at(dn) * near_a) * (1.0 - far.at(df) * far_a);
                    cv.put(x, y, Rgb(0.0, 0.0, 0.0), a);
                }
                let cov = clamp01(0.5 - dd) as f32;
                if cov > 0.0 {
                    /* glass, as the pill's own (js/pill.js): lit from above, warm at its foot, deeper towards its rim */
                    let (u, down, up) = ((fx - x0) / sw, (fy - y0) / sr, (y0 + sh - fy) / sr);
                    let c = if down < 1.0 { mix(top, art.bg, down as f32) } else { mix(art.bg2, art.bg, up.min(1.0) as f32) };
                    cv.put(x, y, c, cov);
                    let fall = |d: f64| { let d = clamp01(1.0 - d); d * d };
                    let shine = fall((((u - 0.3) / 0.52).powi(2) + (down / 1.05).powi(2)).sqrt()) as f32;
                    let warm = fall((((u - 0.7) / 0.6).powi(2) + (up / 1.1).powi(2)).sqrt()) as f32;
                    cv.put(x, y, Rgb(1.0, 1.0, 1.0), shine * cov * if art.dark { 0.13 } else { 0.9 });
                    cv.put(x, y, glow, warm * cov * if art.dark { 0.26 } else { 0.16 });
                    let deep = clamp01(1.0 + dd / (3.6 * k)) as f32;
                    cv.put(x, y, if art.dark { Rgb(0.0, 0.0, 0.0) } else { Rgb(0.47, 0.36, 0.16) }, deep * cov * if art.dark { 0.2 } else { 0.06 });
                    /* a glint along the top */
                    if down < 0.62 {
                        let g = clamp01(1.0 - (dd + 1.7 * k).abs() / (0.8 * k)) * (smooth(0.03, 0.24, u) * (1.0 - smooth(0.24, 0.66, u)));
                        cv.put(x, y, Rgb(1.0, 1.0, 1.0), g as f32 * cov * if art.dark { 0.5 } else { 1.0 });
                    }
                    inside.push(i as u32);
                }
                let edge = clamp01(1.0 - (dd + 0.6 * k).abs() / (0.7 * k)) as f32;
                if edge > 0.0 { cv.put(x, y, line.0, line.1 * edge); }
                let lb = clamp01(1.0 - (dd + 0.75 * k).abs() / (0.95 * k)) as f32;
                if lb > 0.0 { band.push((i as u32, lb, fx as f32, fy as f32)); }
            }
        }
    }
    Geo { key, d, ang, base, band, inside }
}

fn paint(st: &mut St) -> Option<Img> {
    let art = st.art.as_ref()?;
    let s = st.show.as_mut()?;
    let (k, w, hh) = (st.k, st.w, st.hh);
    let t = s.t;
    let g = s.gentle;
    let white = Rgb(1.0, 1.0, 1.0);
    let (l, l2) = (s.l, s.l2);
    let lsoft_a = 0.35f32;
    /* on a light capsule the light is drawn a shade deeper, so it is seen */
    let le = if art.dark { l } else { mix(l, Rgb(0.42, 0.28, 0.05), 0.35) };

    /* the shape: from the pill's capsule to the open one, and back when it leaves */
    let close_p = s.closing.map(|c| clamp01((t - c - 220.0) / 650.0)).unwrap_or(0.0);
    let shut = 1.0 - in_out(close_p);
    let (ew, eh) = if s.still { (shut, shut) } else { (spring(t) * shut, spring(t - 70.0) * shut) };
    let e = ew.min(1.0);
    let (fw, fh, fr) = s.from;
    let (ow, oh, or) = (s.wide(k), OH * k, OR * k);
    let (sw, sh) = (fw + (ow - fw) * ew, fh + (oh - fh) * eh);
    let sr = (fr + (or - fr) * eh.min(1.0)).min(sh / 2.0);
    let m = M * k;
    let cx = match s.anchor.as_str() { "corner" => w as f64 - m - sw / 2.0, _ => w as f64 / 2.0 };
    let cy = match s.anchor.as_str() { "corner" => hh as f64 - m - sh / 2.0, "top" => m + sh / 2.0, _ => hh as f64 / 2.0 };
    let (x0, y0) = (cx - sw / 2.0, cy - sh / 2.0);
    let leaving = s.closing.map(|c| 1.0 - clamp01((t - c) / 240.0)).unwrap_or(1.0);
    let lit_fade = (leaving * (1.0 - close_p)) as f32;

    /* how much light each part has now */
    let mut ring_a = 0f32;
    let mut aura_a = 0f32;
    let mut aura_sigma = 12.0 * k;
    let mut nur_head = None;
    let mut rest_band = 0f32;
    let mut horizon = 0f64;
    if s.still {
        rest_band = 0.6;
        if s.style == Style::Ufuq { horizon = 0.62; }
    } else {
        match s.style {
            Style::Nur => {
                let (a0, total) = (300.0, lap(g) * laps(g));
                let p = (t - a0) / lap(g);
                if t >= a0 && t < a0 + total {
                    nur_head = Some(-90.0 + 360.0 * in_out(p.fract()) + 360.0 * p.floor());
                    ring_a = ramp(t, a0, 400.0) as f32;
                    aura_a = if g { 0.24 } else { 0.38 };
                    aura_sigma = 9.0 * k;
                }
                let fade = ramp(t, a0 + total - 200.0, 600.0) as f32;
                if t >= a0 + total - 200.0 { rest_band = 0.85 * fade; ring_a *= 1.0 - fade; }
            }
            Style::Misbaha => { aura_a = 0.16 * (ramp(t, 650.0, 400.0) * (1.0 - ramp(t, settled(s) - 900.0, 900.0))) as f32; }
            Style::Nafas => {
                if t < 3400.0 * breaths(g) {
                    let ph = (t / 3400.0).fract();
                    let b = if ph < 0.45 { smooth(0.0, 0.45, ph) } else { 1.0 - smooth(0.45, 1.0, ph) };
                    aura_a = 0.7 * b as f32;
                    aura_sigma = (12.0 + 8.0 * b) * k;
                    rest_band = 0.1 + 0.5 * b as f32;
                } else { rest_band = 0.35 * ramp(t, 3400.0 * breaths(g), 400.0) as f32 + 0.1; }
            }
            Style::Qalam => {
                let wr = write_ms(g);
                aura_a = 0.26 * (ramp(t, 700.0, 400.0) * (1.0 - ramp(t, 700.0 + wr - 300.0, 600.0))) as f32;
                aura_sigma = 10.0 * k;
                if t >= 700.0 + wr { rest_band = 0.85; }
            }
            Style::Ufuq => {
                let p = clamp01((t - 500.0) / 3600.0);
                horizon = if p < 0.6 { out_cubic(p / 0.6) } else { 1.0 - 0.38 * smooth(0.6, 1.0, p) };
                aura_a = 0.45 * ramp(t, 500.0, 900.0) as f32;
                aura_sigma = 11.0 * k;
            }
        }
    }
    let qalam_edge = if s.style == Style::Qalam && !s.still { in_out(ramp(t, 700.0 + write_ms(g), 1600.0)) } else { 1.0 };
    let bloom = s.counted.map(|c| clamp01((t - c) / 900.0));
    let line = if art.dark { (art.t1, 0.12f32) } else { (Rgb(0.25, 0.18, 0.07), 0.14f32) };

    /* the still layer, then the light over it */
    let gm = geo(st.geo.take(), w, hh, k, cx, cy, sw, sh, sr, (0.4 + 0.6 * e) as f32, art, le, s.style == Style::Nur);
    let mut px = gm.base.clone();
    {
        let mut cv = Canvas { px: &mut px, w, h: hh };
        /* the glow around it */
        if aura_a * lit_fade > 0.003 {
            let lut = Lut::new(aura_sigma, m);
            let a0 = aura_a * lit_fade;
            for (i, &dd) in gm.d.iter().enumerate() {
                if !dd.is_finite() || dd < -(sh as f32) / 2.0 { continue; }
                let mut a = a0 * lut.at(dd);
                if a < 0.003 { continue; }
                let (x, y) = (i as i32 % w, i as i32 / w);
                if let Some(head) = nur_head {
                    let f = ((gm.ang[i] as f64 - head) / 360.0).rem_euclid(1.0);
                    a *= if f < 0.6 { 0.0 } else if f < 0.88 { ((f - 0.6) / 0.28) as f32 } else { (1.0 - (f - 0.88) / 0.12) as f32 };
                }
                if s.style == Style::Ufuq { a *= smooth(cy - sh * 0.2, cy + sh / 2.0, y as f64 + 0.5) as f32; }
                /* light under the capsule only shows past its edge */
                if dd < 0.0 { a *= clamp01(1.0 + dd as f64 / (1.5 * k)) as f32; }
                cv.put(x, y, l, a);
            }
        }
        /* Ufuq's horizon, inside */
        if horizon > 0.0 && lit_fade > 0.0 {
            let rx = 0.62 * 1.2 * sw;
            let ry = (horizon * 1.6 * sh).max(1.0);
            let yb = y0 + sh + 0.6 * sh;
            for &i in &gm.inside {
                let (x, y) = (i as i32 % w, i as i32 / w);
                let (fx, fy) = (x as f64 + 0.5, y as f64 + 0.5);
                let cov = clamp01(0.5 - gm.d[i as usize] as f64) as f32;
                let dist = (((fx - cx) / rx).powi(2) + ((fy - yb) / ry).powi(2)).sqrt();
                if dist >= 0.78 { continue; }
                let (c, a) = if dist < 0.22 { (mix(l2, l, (dist / 0.22) as f32), 1.0) } else if dist < 0.52 { (l, 1.0 - (dist - 0.22) as f32 / 0.30 * (1.0 - lsoft_a)) } else { (l, lsoft_a * (1.0 - (dist - 0.52) as f32 / 0.26)) };
                cv.put(x, y, c, a * 0.75 * cov * lit_fade);
                let ly = (fy - (y0 + sh - 1.0 * k)).abs();
                if ly < 1.6 * k {
                    let hx = 1.0 - ((fx - cx).abs() / (sw * 0.42)).min(1.0);
                    cv.put(x, y, l2, (hx * (1.0 - ly / (1.6 * k)) * horizon) as f32 * cov * lit_fade);
                }
            }
        }
        /* light along the edge */
        for &(i, lb, fx, fy) in &gm.band {
            let (x, y) = (i as i32 % w, i as i32 / w);
            let (fx, fy) = (fx as f64, fy as f64);
            if let Some(head) = nur_head {
                let ang = (fx - cx).atan2(-(fy - cy)).to_degrees();
                let (b, wh) = comet(((ang - head) / 360.0).rem_euclid(1.0));
                if b > 0.0 { cv.put(x, y, mix(le, if art.dark { white } else { l }, wh), b * lb * ring_a * lit_fade); }
            }
            if rest_band > 0.0 {
                let hx = 1.0 - ((fx - cx).abs() / (sw / 2.0)).min(1.0);
                let mut a = rest_band * (lsoft_a + (1.0 - lsoft_a) * hx as f32);
                if qalam_edge < 1.0 && perim(fx, fy, x0, y0, sw, sh, sr) > qalam_edge { a = 0.0; }
                cv.put(x, y, le, a * lb * lit_fade);
            }
            if let Some(b) = bloom { cv.put(x, y, le, (1.0 - b) as f32 * lb); }
        }
        /* counting: a ring of light leaves the edge */
        if let Some(b) = bloom.filter(|b| *b < 1.0) {
            let rd = (b * 22.0 * k) as f32;
            let (wd_, fade) = ((4.0 * k) as f32, (1.0 - b) as f32 * 0.8);
            for (i, &dd) in gm.d.iter().enumerate() {
                if !(dd > 0.0 && (dd - rd).abs() < wd_) { continue; }
                cv.put(i as i32 % w, i as i32 / w, l, fade * (1.0 - (dd - rd).abs() / wd_));
            }
        }

        /* the pill's own face, fading as it opens and returning as it closes */
        if let Some(face) = s.face.as_ref() {
            let op = (if s.closing.is_some() { ramp(close_p, 0.55, 0.45) } else if s.still { 0.0 } else { 1.0 - ramp(t, 90.0, 240.0) }) as f32;
            /* the face travels with the capsule's edges, so the two are one shape */
            let (mx, my) = ((face.w as f64 - s.from.0) / 2.0, (face.h as f64 - s.from.1) / 2.0);
            let (dw, dh) = (sw + 2.0 * mx, sh + 2.0 * my);
            cv.img_slice(face, cx - dw / 2.0, cy - dh / 2.0, dw, dh, my + s.from.1 * 0.2, op);
        }

        /* the beads */
        if s.style == Style::Misbaha && !s.still {
            let step = bead_step(g);
            let (bx, by, bw, bh, br) = (x0 - 4.0 * k, y0 - 4.0 * k, sw + 8.0 * k, sh + 8.0 * k, sr + 4.0 * k);
            let all_end = 650.0 + 33.0 * step + 2600.0;
            for i in 0..33 {
                let on = 650.0 + i as f64 * step;
                let mut op = if t < on { 0.0 } else if t < on + bead_on(g) { 0.95 * ramp(t, on, 150.0) } else { 0.14 + 0.81 * (1.0 - ramp(t, on + bead_on(g), 500.0)) };
                if t > all_end { op *= 1.0 - ramp(t, all_end, 1200.0); }
                if let Some(b) = bloom { op = op.max(0.95 * (1.0 - b)); }
                if s.pace.is_some() { continue; }
                if op <= 0.003 { continue; }
                let (bx_, by_) = along(if art.ar { -(i as f64) } else { i as f64 } / 33.0, bx, by, bw, bh, br);
                let r = (if i % 11 == 0 { 2.7 } else { 1.8 }) * k;
                let lit = op > 0.5;
                cv.dot(bx_, by_, r, l, op as f32 * lit_fade, if lit { 3.5 * k } else { 0.0 }, 0.55 * op as f32 * lit_fade);
            }
        }

        /* "pace me": thirty-three beads keep time around the edge; the next one fills as its turn comes */
        if let Some(p) = s.pace {
            let (bx, by, bw, bh, br) = (x0 - 4.0 * k, y0 - 4.0 * k, sw + 8.0 * k, sh + 8.0 * k, sr + 4.0 * k);
            let el = p.elapsed(t);
            let within = if p.finished.is_some() { 1.0 } else { (el % s.rep) / s.rep };
            let dim = if p.paused { 0.45 } else { 1.0 };
            let appear = ramp(t, p.from.min(t), 350.0).max(if p.before > 0.0 { 1.0 } else { 0.0 });
            for i in 0..ROUND {
                let (bx_, by_) = along(if art.ar { -(i as f64) } else { i as f64 } / ROUND as f64, bx, by, bw, bh, br);
                let big = i % 11 == 0;
                /* the bead just counted swells a little, and settles */
                let swell = if i + 1 == p.done && !s.still { (clamp01((t - s.ticked) / 320.0) * std::f64::consts::PI).sin() * 0.55 } else { 0.0 };
                let r = (if big { 2.6 } else { 1.8 }) * k * (1.0 + swell);
                let (op, halo) = if i < p.done { (0.95, 0.5) } else if i == p.done && p.finished.is_none() { (0.22 + 0.7 * smooth(0.0, 1.0, within), 0.45 * within) } else { (0.16, 0.0) };
                let bl = bloom.map(|b| 0.95 * (1.0 - b)).unwrap_or(0.0);
                let op = op.max(bl) * dim * appear;
                cv.dot(bx_, by_, r, le, op as f32 * lit_fade, if halo > 0.0 || bl > 0.0 { 3.6 * k } else { 0.0 }, (halo.max(bl * 0.6) * dim * appear) as f32 * lit_fade);
            }
        }

        /* the grains in the glass, as on the phone's island, and the light that fills with the count: they scatter from
           a click, stir with each count, and give way to the pointer */
        {
            let bf = leaving * smooth(0.45, 0.85, e);
            if bf > 0.003 {
                let ink = if art.dark { l2 } else { le };
                let rgb = |c: Rgb| [c.0 as f64 * 255.0, c.1 as f64 * 255.0, c.2 as f64 * 255.0];
                let d = &gm.d;
                let mut put = |x: i32, y: i32, c: [f64; 3], a: f64| {
                    if x < 0 || y < 0 || x >= w || y >= hh { return; }
                    let inside = clamp01(-(d[(y * w + x) as usize] as f64) - 1.2 * k);
                    if inside > 0.0 { cv.put(x, y, Rgb((c[0] / 255.0) as f32, (c[1] / 255.0) as f32, (c[2] / 255.0) as f32), (a * inside * bf) as f32); }
                };
                pill::pool(&mut put, x0, y0, sw, sh, s.fill, k, rgb(l), !art.dark, art.ar, false);
                let at = (s.at.0 - x0 / k, s.at.1 - y0 / k);
                if s.part > 0.0 { pill::glint(&mut put, s.at.0 * k, s.at.1 * k, k, s.part, !art.dark); }
                let burst = s.burst.map(|(t0, x, y, much)| { let a = (t - t0).max(0.0) / 1000.0; (x - x0 / k, y - y0 / k, if a < 1.25 { much * 16.0 * a * (-6.0 * a).exp() } else { 0.0 }) }).filter(|b| b.2 > 0.004 && !s.still);
                pill::dust(&mut put, x0, y0, sw / k, sh / k, k, &pill::Dust { rgb: rgb(ink), light: !art.dark, ar: art.ar, phase: 1.0 + t / 1000.0, frac: s.fill, at, part: s.part * 0.8, burst });
            }
        }

        /* the words */
        let rtl = art.ar;
        let (a_in, t_in) = words_in(s, t);
        let wf = (leaving * smooth(0.45, 0.85, e)) as f32;
        let wd = &s.words;
        let gap = 1.0 * k;
        /* the high marks reach above the line: with a second line under it, the two sit a touch lower */
        let low = if wd.tr.is_some() { 2.4 * k } else { 1.0 * k };
        let block = wd.ar.tall() + wd.tr.as_ref().map(|t| gap + t.h as f64).unwrap_or(0.0);
        let rise = if s.still || s.style == Style::Qalam { 0.0 } else { (1.0 - out_cubic(a_in)) * 3.0 * k };
        let top = cy - block / 2.0 + low + rise;
        let ring_cx = if rtl { x0 + PAD_E * k + RING * k / 2.0 } else { x0 + sw - PAD_E * k - RING * k / 2.0 };
        let text_x = |mw: i32| if rtl { x0 + sw - PAD_S * k - mw as f64 } else { x0 + PAD_S * k };
        let tint_tr = if art.dark { l } else { mix(l, Rgb(0.165, 0.11, 0.0), 0.42) };
        if wf > 0.003 {
            /* another dhikr takes the place of this one: one leaves as the other arrives */
            let turned = s.swap.is_some();
            if let Some((t0, old, dir)) = s.swap.as_ref() {
                let u = out_cubic(if s.still { 1.0 } else { ramp(t, *t0, SWAP) });
                for (w, op, dy) in [(old, 1.0 - u, -dir * 9.0 * k * u), (wd, u, dir * 9.0 * k * (1.0 - u))] {
                    let op = op as f32 * wf;
                    let block = w.ar.tall() + w.tr.as_ref().map(|t| gap + t.h as f64).unwrap_or(0.0);
                    let top = cy - block / 2.0 + low + dy;
                    cv.mask(&w.ar, text_x(w.ar.w), top, art.t1, op, None);
                    if let Some(tr) = w.tr.as_ref() {
                        let ty = top + w.ar.tall() + gap;
                        cv.mask(tr, text_x(tr.w), ty, tint_tr, op, None);
                        if let Some(en) = w.en.as_ref() { cv.mask(en, text_x(tr.w) + tr.w as f64 + 2.0 * k, ty, art.t2, op, None); }
                    }
                }
            }
            let ax = text_x(wd.ar.w);
            match s.style {
                _ if turned => {}
                Style::Nafas if !s.still => {
                    let f = out_cubic(a_in) as f32;
                    let pre = ramp(t, 350.0, 400.0) as f32;
                    if let Some(soft) = wd.ar_soft.as_ref() { cv.mask(soft, ax, top, art.t1, (1.0 - f) * pre * 0.9 * wf, None); }
                    cv.mask(&wd.ar, ax, top, art.t1, f * wf, None);
                }
                Style::Qalam if !s.still => {
                    let p = in_out(ramp(t, 700.0, write_ms(g)));
                    let sweep = -0.1 + 1.3 * p;
                    let rv = move |fxm: f64| -> f32 { (1.0 - smooth(sweep - 0.08, sweep + 0.04, 1.0 - fxm)) as f32 };
                    cv.mask(&wd.ar, ax, top, art.t1, wf, Some(&rv));
                    let pen = -0.14 + 1.26 * p;
                    let pa = if p < 0.1 { p / 0.1 } else if p > 0.86 { (1.0 - p) / 0.14 } else { 1.0 };
                    if t > 700.0 && p < 1.0 {
                        let pxx = ax + wd.ar.w as f64 * (1.0 - pen);
                        cv.dot(pxx, top + wd.ar.tall() * 0.62, 2.6 * k, mix(white, l2, 0.3), pa as f32 * wf, 5.0 * k, 0.55 * pa as f32 * wf);
                    }
                }
                _ => cv.mask(&wd.ar, ax, top, art.t1, a_in as f32 * wf, None),
            }
            if let Some(tr) = wd.tr.as_ref().filter(|_| !turned) {
                let ty = top + wd.ar.tall() + gap;
                let nafas = s.style == Style::Nafas && !s.still;
                let f = if nafas { out_cubic(t_in) as f32 } else { t_in as f32 };
                if nafas { if let Some(soft) = wd.tr_soft.as_ref() { cv.mask(soft, text_x(tr.w), ty, tint_tr, (1.0 - f) * 0.5 * ramp(t, 800.0, 400.0) as f32 * wf, None); } }
                cv.mask(tr, text_x(tr.w), ty, tint_tr, f * wf, None);
                if let Some(en) = wd.en.as_ref() { cv.mask(en, text_x(tr.w) + tr.w as f64 + 2.0 * k, ty, art.t2, f * wf, None); }
            }

            /* the count, and the ring that empties while it waits */
            let counted = s.counted.is_some();
            let ring_op = (ramp(t, 400.0, 500.0) * leaving * smooth(0.55, 0.9, e)) as f32;
            let r2 = RING * k / 2.0 * if s.hover && !counted { 1.04 } else { 1.0 };
            let remain = 1.0 - clamp01(s.held / HOLD);
            let ext = (r2 + 2.0).ceil() as i32;
            let (rcx, rcy) = (ring_cx, cy);
            for y in (rcy as i32 - ext)..=(rcy as i32 + ext) {
                for x in (rcx as i32 - ext)..=(rcx as i32 + ext) {
                    let (dx, dy) = (x as f64 + 0.5 - rcx, y as f64 + 0.5 - rcy);
                    let dist = (dx * dx + dy * dy).sqrt();
                    if counted { cv.put(x, y, l, clamp01(r2 - dist + 0.5) as f32 * ring_op); continue; }
                    let edge = clamp01(1.0 - (dist - (r2 - 0.6 * k)).abs() / (0.65 * k)) as f32;
                    if edge <= 0.0 { continue; }
                    cv.put(x, y, if s.hover { l } else { line.0 }, edge * (if s.hover { 0.7 } else { line.1 * 1.6 }) * ring_op);
                    let a = ((if rtl { -dx } else { dx }).atan2(-dy) / std::f64::consts::TAU).rem_euclid(1.0);
                    match s.pace {
                        Some(p) => { let f = (p.elapsed(t) / s.rep / ROUND as f64).min(1.0); if a <= f { cv.put(x, y, le, edge.max(clamp01(1.0 - (dist - (r2 - 0.9 * k)).abs() / (1.1 * k)) as f32) * 0.95 * ring_op); } }
                        None => if a <= remain { cv.put(x, y, l, edge * 0.55 * ring_op); },
                    }
                }
            }
            /* ▶ waits in the ring until the first click: nothing is counted before it */
            let invite = s.auto && s.pace.is_none() && !counted;
            let shown = s.pace.map(|p| p.done as u64).unwrap_or(s.today);
            let digits_of = |n: u64| -> Vec<usize> { n.to_string().bytes().map(|b| (b - b'0') as usize).collect() };
            /* what a click will do, shown in the ring: begin, pause, carry on; and ✓ when the round is whole */
            let whole = s.pace.is_some_and(|p| p.finished.is_some());
            let paused = s.pace.is_some_and(|p| p.paused && p.finished.is_none());
            let hold = s.hover && !s.on_x && !paused && s.pace.is_some_and(|p| p.finished.is_none());
            let sign = invite || whole || paused || hold;
            let dg = &wd.digits;
            let cell = wd.cell * dg.w as f64 / (wd.cell * 10.0 + wd.colon.ceil());
            let ny = rcy - 4.5 * k - dg.h as f64 / 2.0;
            let dcol = if counted { Rgb(0.07, 0.05, 0.01) } else { art.t1 };
            /* ▶, drawn: a round at your pace */
            if invite || paused {
                let (tx, ty, tr_) = (rcx + if rtl { -1.2 } else { 1.2 } * k, if invite { rcy } else { rcy - 5.0 * k }, if invite { 6.4 } else { 5.0 } * k);
                for y in (ty - tr_ - 1.0) as i32..=(ty + tr_ + 1.0) as i32 {
                    for x in (tx - tr_ - 1.0) as i32..=(tx + tr_ + 1.0) as i32 {
                        let (u, v) = (x as f64 + 0.5 - tx, y as f64 + 0.5 - ty);
                        /* a triangle pointing to the end of the line */
                        let u = if rtl { -u } else { u };
                        let d1 = -(u + tr_ * 0.5);
                        let d2 = (u * 0.5 + v * 0.866) - tr_ * 0.5;
                        let d3 = (u * 0.5 - v * 0.866) - tr_ * 0.5;
                        cv.put(x, y, le, clamp01(0.5 - d1.max(d2).max(d3)) as f32 * ring_op);
                    }
                }
            }
            /* two bars, or a tick drawn in one stroke */
            if hold || whole {
                let (gx, gy, u) = (rcx, rcy - 5.0 * k, 5.0 * k);
                let seg = |px: f64, py: f64, a: (f64, f64), b: (f64, f64)| {
                    let (vx, vy) = (b.0 - a.0, b.1 - a.1);
                    let q = clamp01(((px - a.0) * vx + (py - a.1) * vy) / (vx * vx + vy * vy).max(1e-6));
                    ((px - a.0 - vx * q).powi(2) + (py - a.1 - vy * q).powi(2)).sqrt()
                };
                let since = s.pace.and_then(|p| p.finished).map(|f| if s.still { 1.0 } else { out_cubic((t - f) / 380.0) }).unwrap_or(1.0);
                let (a, b, c) = ((gx - 1.0 * u, gy + 0.05 * u), (gx - 0.3 * u, gy + 0.72 * u), (gx + 1.05 * u, gy - 0.72 * u));
                let first = clamp01(since / 0.35);
                let second = clamp01((since - 0.35) / 0.65);
                for y in (gy - u - 3.0) as i32..=(gy + u + 3.0) as i32 {
                    for x in (gx - u * 1.3 - 3.0) as i32..=(gx + u * 1.3 + 3.0) as i32 {
                        let (px, py) = (x as f64 + 0.5, y as f64 + 0.5);
                        let d = if whole {
                            let d1 = seg(px, py, a, (a.0 + (b.0 - a.0) * first, a.1 + (b.1 - a.1) * first));
                            if second > 0.0 { d1.min(seg(px, py, b, (b.0 + (c.0 - b.0) * second, b.1 + (c.1 - b.1) * second))) } else { d1 }
                        } else {
                            let e = 0.48 * u;
                            seg(px, py, (gx - e, gy - 0.62 * u), (gx - e, gy + 0.62 * u)).min(seg(px, py, (gx + e, gy - 0.62 * u), (gx + e, gy + 0.62 * u)))
                        };
                        cv.put(x, y, if whole { dcol } else { le }, clamp01(1.05 * k - d + 0.5) as f32 * ring_op);
                    }
                }
            }
            /* the count: only the digit that changed rolls, the new one rising as the old one leaves */
            if !sign {
                let now = digits_of(shown);
                let was = digits_of(shown.saturating_sub(1));
                let roll = if s.still || s.ticked <= 0.0 || was.len() != now.len() { 1.0 } else { out_cubic((t - s.ticked) / ROLL) };
                let mut nx = rcx - now.len() as f64 * cell / 2.0;
                for (i, &d) in now.iter().enumerate() {
                    let same = roll >= 1.0 || was[i] == d;
                    let parts: [(usize, f64, f64); 2] = [(d, if same { 0.0 } else { (1.0 - roll) * 7.0 * k }, if same { 1.0 } else { roll }), (was.get(i).copied().unwrap_or(d), -roll * 7.0 * k, if same { 0.0 } else { 1.0 - roll })];
                    for (n, dy, op) in parts {
                        if op <= 0.0 { continue; }
                        let (sx, ex) = ((n as f64 * cell).round() as i32, ((n as f64 + 1.0) * cell).round() as i32);
                        for y in 0..dg.h { for x in sx..ex.min(dg.w) {
                            let v = dg.a[(y * dg.w + x) as usize];
                            if v > 0 { cv.put(nx.round() as i32 + x - sx, (ny + dy).round() as i32 + y, dcol, v as f32 / 255.0 * ring_op * op as f32); }
                        } }
                    }
                    nx += cell;
                }
            }
            let lab = if s.pace.is_some() { wd.of33.as_ref().unwrap_or(&wd.today) } else if s.hover && !counted { &wd.count } else { &wd.today };
            let lcol = if counted { Rgb(0.07, 0.05, 0.01) } else if s.hover || s.pace.is_some() { le } else { art.t2 };
            if !invite { cv.mask(lab, rcx - lab.w as f64 / 2.0, rcy + 3.0 * k, lcol, ring_op * if counted { 0.75 } else { 1.0 }, None); }

            /* × on the near corner while the pointer rests on it */
            if s.hover && s.closing.is_none() && s.counted.is_none() {
                let (xc, yc) = if rtl { (x0 + sw - CORNER * k, y0 + CORNER * k) } else { (x0 + CORNER * k, y0 + CORNER * k) };
                let r = 10.0 * k;
                for y in (yc - r - 2.0) as i32..=(yc + r + 2.0) as i32 {
                    for x in (xc - r - 2.0) as i32..=(xc + r + 2.0) as i32 {
                        let (u, v) = (x as f64 + 0.5 - xc, y as f64 + 0.5 - yc);
                        let dd = (u * u + v * v).sqrt();
                        if dd > r + 1.0 { continue; }
                        cv.put(x, y, art.bg, clamp01(r - dd + 0.5) as f32);
                        cv.put(x, y, line.0, clamp01(1.0 - (dd - r + 0.6 * k).abs() / (0.65 * k)) as f32 * line.1 * 2.0);
                        if u.abs() < 3.4 * k && v.abs() < 3.4 * k {
                            let dl = ((u - v).abs()).min((u + v).abs()) / std::f64::consts::SQRT_2;
                            cv.put(x, y, if s.on_x { art.t1 } else { art.t2 }, clamp01(0.7 * k - dl + 0.5) as f32);
                        }
                    }
                }
            }
        }
    }
    st.geo = Some(gm);
    let _ = (or, ow, oh);
    Some(Img { w: w as u32, h: hh as u32, px })
}

/* ---------- the window ---------- */
fn frame(st: &mut St) -> bool {
    let k = st.k;
    let Some(s) = st.show.as_mut() else { return false };
    let now = Instant::now();
    let dt = now.duration_since(s.last).as_secs_f64() * 1000.0;
    s.last = now;
    s.t = now.duration_since(s.t0).as_secs_f64() * 1000.0;
    let mut ticked = false;
    if let Some(p) = s.pace.as_mut() {
        if p.finished.is_none() {
            let n = ((p.elapsed(s.t) / s.rep) as u32).min(ROUND);
            if n > p.done { s.today += (n - p.done) as u64; p.done = n; s.ticked = s.t; ticked = true; }
            if n >= ROUND { p.finished = Some(s.t); s.counted = Some(s.t); }
        }
    }
    /* each count stirs the grains from its ring; the last one, all of them */
    if ticked {
        let whole = s.pace.is_some_and(|p| p.finished.is_some());
        let ow = s.wide(st.k) / k;
        let c = if s.anchor == "corner" { (st.w as f64 / k - M - ow / 2.0, st.hh as f64 / k - M - OH / 2.0) } else if s.anchor == "top" { (st.w as f64 / k / 2.0, M + OH / 2.0) } else { (st.w as f64 / k / 2.0, st.hh as f64 / k / 2.0) };
        let x = c.0 + if st.art.as_ref().is_some_and(|a| a.ar) { -1.0 } else { 1.0 } * (ow / 2.0 - PAD_E - RING / 2.0);
        s.burst = Some((s.t, x, c.1, if whole { 1.0 } else { 0.3 }));
    }
    let to = s.pace.map(|p| p.done as f64 / ROUND as f64).unwrap_or(if s.counted.is_some() { 1.0 } else { 0.0 });
    if s.still { s.fill = to; s.part = 0.0; } else {
        s.fill += (to - s.fill) * (1.0 - (-dt / 240.0).exp());
        s.part += (if s.hover { 1.0 } else { 0.0 } - s.part) * (1.0 - (-dt / 140.0).exp());
    }
    if s.swap.as_ref().is_some_and(|w| s.t > w.0 + SWAP) { if let Some(w) = s.swap.as_mut() { w.0 = -SWAP; } }
    let turning = s.swap.as_ref().is_some_and(|w| w.0 > 0.0);
    let pacing = s.pace.map(|p| p.finished.is_none()).unwrap_or(false);
    if s.closing.is_none() && !pacing && s.t > settled(s) && !s.hover && s.counted.is_none() { s.held += dt.min(250.0); }
    let after = if s.pace.is_some() { 2400.0 } else { 1300.0 };
    if s.closing.is_none() && (s.held >= HOLD || s.counted.map(|c| s.t > c + after).unwrap_or(false)) { s.closing = Some(s.t); }
    if let Some(c) = s.closing { if s.t > c + 220.0 + 650.0 { return false; } }
    /* once the light has come and gone, a frame is drawn only when something on it changes */
    let calm = s.closing.is_none() && s.counted.is_none() && !pacing && !turning && s.t > settled(s) + 200.0;
    let sig = (calm, (s.held / HOLD * 600.0) as i64 + 1000 * s.on_ring as i64, s.hover, s.on_x);
    /* the band keeps drifting while it waits; only with Windows' animations off does a still frame stay as it is */
    if calm && s.still && s.last_sig == Some(sig) { return true; }
    s.last_sig = Some(sig);
    if calm != s.calm {
        s.calm = calm;
        unsafe { SetTimer(Some(st.hwnd), FRAME, if calm { 40 } else { 16 }, None); }
    }
    if let Some(img) = paint(st) {
        let mut r = RECT::default();
        unsafe { let _ = GetWindowRect(st.hwnd, &mut r); }
        pill::push(st.hwnd, &img, POINT { x: r.left, y: r.top });
        /* development: every frame to a folder, to be looked at one by one */
        #[cfg(debug_assertions)]
        if let Some(dir) = ac::env("ADHKAR_NUDGE_DUMP") {
            if let Some(s) = st.show.as_ref() {
                let name = format!("{}/{:?}-{:05}.raw", dir, s.style as u8, s.t as u64);
                let mut b = Vec::with_capacity(img.px.len() + 8);
                b.extend_from_slice(&img.w.to_le_bytes()); b.extend_from_slice(&img.h.to_le_bytes()); b.extend_from_slice(&img.px);
                let _ = std::fs::write(name, b);
            }
        }
    }
    true
}
fn finish(st: &mut St) {
    if let Some(s) = st.show.take() {
        let n = s.pace.map(|p| p.done).unwrap_or(0) + if s.pace.is_none() && s.counted.is_some() { 1 } else { 0 };
        if n > 0 { let id = s.id.clone(); ac::later(move || if let Some(a) = crate::app() { a.nudge_counted(&id, n); }); }
    }
    unsafe { let _ = KillTimer(Some(st.hwnd), FRAME); let _ = ShowWindow(st.hwnd, SW_HIDE); }
    ac::later(|| if let Some(a) = crate::app() { a.nudge_done(); });
}
fn hit(st: &St, x: i32, y: i32) -> (bool, bool, bool) {
    let (Some(s), Some(art)) = (st.show.as_ref(), st.art.as_ref()) else { return (false, false, false) };
    let k = st.k;
    let (sw, sh) = (s.wide(k), OH * k);
    let m = M * k;
    let cx = match s.anchor.as_str() { "corner" => st.w as f64 - m - sw / 2.0, _ => st.w as f64 / 2.0 };
    let cy = match s.anchor.as_str() { "corner" => st.hh as f64 - m - sh / 2.0, "top" => m + sh / 2.0, _ => st.hh as f64 / 2.0 };
    let (fx, fy) = (x as f64, y as f64);
    let (xc, yc) = if art.ar { (cx + sw / 2.0 - CORNER * k, cy - sh / 2.0 + CORNER * k) } else { (cx - sw / 2.0 + CORNER * k, cy - sh / 2.0 + CORNER * k) };
    let on_x = ((fx - xc).powi(2) + (fy - yc).powi(2)).sqrt() < 11.0 * k;
    let rcx = if art.ar { cx - sw / 2.0 + PAD_E * k + RING * k / 2.0 } else { cx + sw / 2.0 - PAD_E * k - RING * k / 2.0 };
    let on_ring = !on_x && ((fx - rcx).powi(2) + (fy - cy).powi(2)).sqrt() < (RING / 2.0 + 4.0) * k;
    (on_x || sdf(fx, fy, cx, cy, sw / 2.0, sh / 2.0, OR * k) < 0.0, on_x, on_ring)
}

extern "system" fn wndproc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    let x = (lp.0 & 0xffff) as i16 as i32;
    let y = ((lp.0 >> 16) & 0xffff) as i16 as i32;
    unsafe {
        match msg {
            WM_TIMER if wp.0 == FRAME => {
                with(|st| if !frame(st) { finish(st); });
                LRESULT(0)
            }
            WM_MOUSEMOVE => {
                with(|st| {
                    let (inside, on_x, on_ring) = hit(st, x, y);
                    let k = st.k;
                    if let Some(s) = st.show.as_mut() {
                        s.at = (x as f64 / k, y as f64 / k);
                        s.on_ring = on_ring;
                        if !s.tracking {
                            s.tracking = true;
                            let mut t = TRACKMOUSEEVENT { cbSize: std::mem::size_of::<TRACKMOUSEEVENT>() as u32, dwFlags: TME_LEAVE, hwndTrack: hwnd, dwHoverTime: 0 };
                            let _ = TrackMouseEvent(&mut t);
                        }
                        s.hover = inside; s.on_x = on_x;
                    }
                    let _ = SetCursor(Some(LoadCursorW(None, if inside { IDC_HAND } else { IDC_ARROW }).unwrap_or_default()));
                });
                LRESULT(0)
            }
            WM_MOUSELEAVE => { with(|st| if let Some(s) = st.show.as_mut() { s.tracking = false; s.hover = false; s.on_x = false; s.on_ring = false; }); LRESULT(0) }
            WM_LBUTTONUP => {
                with(|st| {
                    let (inside, on_x, _) = hit(st, x, y);
                    let k = st.k;
                    let Some(s) = st.show.as_mut() else { return };
                    if s.closing.is_some() { return; }
                    /* × lets it go; a round already begun keeps what was counted */
                    if on_x { s.closing = Some(s.t); return; }
                    if !inside { return; }
                    s.burst = Some((s.t, x as f64 / k, y as f64 / k, 1.0));
                    match s.pace.as_mut() {
                        /* during a round, a click anywhere pauses it, and another carries on */
                        Some(p) if p.finished.is_none() => {
                            if p.paused { p.paused = false; p.from = s.t; } else { p.before = p.elapsed(s.t); p.paused = true; }
                        }
                        Some(_) => {}
                        None if s.counted.is_some() => {}
                        /* the first click begins a round at your pace; in click-only mode it counts one */
                        None if s.auto => { s.pace = Some(Pace { from: s.t, before: 0.0, paused: false, done: 0, finished: None }); }
                        None => { s.counted = Some(s.t); s.today += 1; s.ticked = s.t; }
                    }
                });
                LRESULT(0)
            }
            WM_LBUTTONDBLCLK => { ac::later(|| if let Some(a) = crate::app() { a.bring(); a.route("tracker"); }); LRESULT(0) }
            /* the wheel turns to another dhikr, until one is begun */
            WM_MOUSEWHEEL => {
                with(|st| {
                    let d = ((wp.0 >> 16) & 0xffff) as i16 as i32;
                    let turn = st.show.as_mut().map(|s| {
                        if s.pace.is_some() || s.counted.is_some() || s.closing.is_some() || s.swap.as_ref().is_some_and(|w| w.0 > 0.0) { return 0; }
                        s.wheel += d;
                        if s.wheel.abs() < 120 { return 0; }
                        let by = -s.wheel.signum();
                        s.wheel = 0;
                        by
                    }).unwrap_or(0);
                    if turn != 0 { another(st, turn); }
                });
                LRESULT(0)
            }
            WM_RBUTTONUP => {
                let ar = with(|st| st.art.as_ref().map(|a| a.ar).unwrap_or(false)).unwrap_or(false);
                let t = |en: &str, a: &str| if ar { a.to_string() } else { en.to_string() };
                let m = CreatePopupMenu().unwrap();
                let _ = AppendMenuW(m, MF_STRING, ID_TRACKER, &h(&t("Open the Tracker", "افتح المتتبع")));
                let _ = AppendMenuW(m, MF_STRING, ID_PAUSE, &h(&t("Pause for an hour", "أوقف لساعة")));
                let _ = AppendMenuW(m, MF_SEPARATOR, 0, PCWSTR::null());
                let _ = AppendMenuW(m, MF_STRING, ID_OPEN, &h(&t("Its settings", "إعداداته")));
                let mut p = POINT::default(); let _ = GetCursorPos(&mut p);
                let _ = SetForegroundWindow(hwnd);
                let id = TrackPopupMenu(m, TPM_RIGHTBUTTON | TPM_RETURNCMD, p.x, p.y, Some(0), hwnd, None).0 as usize;
                let _ = DestroyMenu(m);
                with(|st| if let Some(s) = st.show.as_mut() { if s.closing.is_none() { s.closing = Some(s.t); } });
                match id {
                    ID_TRACKER => ac::later(|| if let Some(a) = crate::app() { a.bring(); a.route("tracker"); }),
                    ID_PAUSE => ac::later(|| if let Some(a) = crate::app() { a.nudge_pause(60.0 * 60_000.0); }),
                    ID_OPEN => ac::later(|| if let Some(a) = crate::app() { a.bring(); a.route("settings/notifications"); }),
                    _ => {}
                }
                LRESULT(0)
            }
            WM_MOUSEACTIVATE => LRESULT(MA_NOACTIVATE as isize),
            _ => DefWindowProcW(hwnd, msg, wp, lp),
        }
    }
}

/* the words of a dhikr at this scale */
fn words(art: &Art, p: &PhraseArt, k: f64, soft: bool) -> Option<Words> {
    let m = |v: &(Pic, f64, f64)| mask_of(&v.0, v.1, v.2, k);
    let ar = Mask { up: (p.up * k).round() as i32, ..m(&p.ar)? };
    let tr = p.tr.as_ref().and_then(m);
    Some(Words {
        ar_soft: if soft { Some(blurred(&ar, (4.0 * k) as i32)) } else { None },
        tr_soft: if soft { tr.as_ref().map(|t| blurred(t, (3.0 * k) as i32)) } else { None },
        ar, tr, en: p.en.as_ref().and_then(m),
        today: m(&art.today)?, count: m(&art.count)?, of33: art.of33.as_ref().and_then(m), digits: m(&art.digits)?,
        cell: art.cell, colon: art.colon,
    })
}
/* the next dhikr, or the one before, in the place of this one */
fn another(st: &mut St, by: i32) {
    let (Some(art), Some(s)) = (st.art.as_ref(), st.show.as_mut()) else { return };
    let n = art.phrases.len() as i32;
    if n < 2 { return; }
    let i = art.phrases.iter().position(|p| p.id == s.id).unwrap_or(0) as i32;
    let p = &art.phrases[(i + by).rem_euclid(n) as usize];
    let Some(w) = words(art, p, st.k, false) else { return };
    let old = std::mem::replace(&mut s.words, w);
    s.id = p.id.clone();
    s.held = 0.0;
    s.swap = Some((s.t.max(1.0), old, by as f64));
    if let Some(ms) = crate::app().and_then(|a| a.nudge_ms(&s.id)) { s.rep = ms.max(325.0); }
    unsafe { SetTimer(Some(st.hwnd), FRAME, 16, None); }
    s.calm = false;
}

fn window() -> Option<HWND> {
    if let Some(h) = with(|st| st.hwnd) { return Some(h); }
    unsafe {
        let inst = GetModuleHandleW(None).ok()?;
        let class = h("AdhkarNudge");
        let wc = WNDCLASSEXW { cbSize: std::mem::size_of::<WNDCLASSEXW>() as u32, style: CS_DBLCLKS, lpfnWndProc: Some(wndproc), hInstance: inst.into(), hCursor: LoadCursorW(None, IDC_ARROW).unwrap_or_default(), lpszClassName: PCWSTR(class.as_ptr()), ..Default::default() };
        RegisterClassExW(&wc);
        let hwnd = CreateWindowExW(WS_EX_LAYERED | WS_EX_TOOLWINDOW | WS_EX_NOACTIVATE | WS_EX_TOPMOST, &class, &h(ac::APP_NAME), WS_POPUP, 0, 0, 1, 1, None, None, Some(inst.into()), None).ok()?;
        ST.with(|s| *s.borrow_mut() = Some(St { hwnd, k: 1.0, w: 1, hh: 1, art: None, show: None, geo: None }));
        Some(hwnd)
    }
}

/* the words and colours from the page, whenever its theme, accent or language change */
pub fn set_art(json: &str) {
    let Ok(o) = serde_json::from_str::<Value>(json) else { return };
    let c = &o["colors"];
    let col = |k: &str, d: Rgb| c[k].as_str().and_then(hex).unwrap_or(d);
    let dark = o["dark"].as_bool() != Some(false);
    let ar = o["ar"].as_bool() == Some(true);
    let phrases = o["phrases"].as_array().cloned().unwrap_or_default().iter().filter_map(|p| Some(PhraseArt {
        id: p["id"].as_str()?.to_string(), up: p["ar"]["up"].as_f64().unwrap_or(0.0), ar: pic3(&p["ar"])?, tr: if ar { None } else { pic3(&p["tr"]) }, en: if ar { None } else { pic3(&p["en"]) },
    })).collect::<Vec<_>>();
    let (Some(today), Some(count), Some(dg)) = (pic3(&o["today"]), pic3(&o["count"]), o["digits"]["img"].as_str().and_then(pill::decode)) else { return };
    let (cell, colon, dh) = (o["digits"]["cell"].as_f64().unwrap_or(9.0), o["digits"]["colon"].as_f64().unwrap_or(4.0), o["digits"]["h"].as_f64().unwrap_or(20.0));
    let dw = cell * 10.0 + colon.ceil();
    let art = Art {
        dark, ar: o["ar"].as_bool() == Some(true),
        bg: col("bg", if dark { Rgb(0.063, 0.075, 0.11) } else { Rgb(1.0, 0.99, 0.976) }),
        bg2: col("bg2", if dark { Rgb(0.047, 0.059, 0.09) } else { Rgb(0.97, 0.95, 0.91) }),
        t1: col("t1", if dark { Rgb(0.96, 0.94, 0.906) } else { Rgb(0.11, 0.1, 0.08) }),
        t2: col("t2", Rgb(0.67, 0.65, 0.62)),
        accent: col("accent", Rgb(0.85, 0.7, 0.44)), accent2: col("accent2", Rgb(0.945, 0.835, 0.62)),
        phrases, today, count, of33: pic3(&o["of33"]), digits: (dg, dw, dh), cell, colon,
    };
    if window().is_none() { return; }
    with(|st| st.art = Some(art));
}
pub fn ready() -> bool { with(|st| st.art.as_ref().map(|a| !a.phrases.is_empty()).unwrap_or(false)).unwrap_or(false) }
/// Put away the one showing now (its counts kept), so another can take its place at once.
pub fn dismiss() {
    let Some(hwnd) = window() else { return };
    let gone = with(|st| st.show.take()).flatten();
    if let Some(s) = gone {
        let n = s.pace.map(|p| p.done).unwrap_or(0) + if s.pace.is_none() && s.counted.is_some() { 1 } else { 0 };
        if n > 0 { let id = s.id.clone(); ac::later(move || if let Some(a) = crate::app() { a.nudge_counted(&id, n); }); }
    }
    unsafe { let _ = KillTimer(Some(hwnd), FRAME); let _ = ShowWindow(hwnd, SW_HIDE); }
}
pub fn showing() -> bool { with(|st| st.show.is_some()).unwrap_or(false) }

/* the colour of the light: the app's accent, emerald, pearl, or the hour's own */
fn light(name: &str, art: &Art, hours: &[(f64, String)], now: f64) -> (Rgb, Rgb) {
    let c = |a: &str, b: &str| (hex(a).unwrap(), hex(b).unwrap());
    match name {
        "emerald" => c("#3cc49a", "#c3f7e3"),
        "pearl" => c("#e8e2d6", "#ffffff"),
        "hour" => {
            /* by the prayer times the page gave; without them, by the clock */
            let part = hours.iter().rev().find(|(t, _)| *t <= now).map(|(_, p)| p.as_str()).unwrap_or_else(|| {
                let hr = unsafe { windows::Win32::System::SystemInformation::GetLocalTime().wHour };
                match hr { 4..=6 => "fajr", 7..=14 => "day", 15..=16 => "asr", 17..=19 => "maghrib", _ => "isha" } });
            match part { "fajr" => c("#7fb0ff", "#d6e6ff"), "day" => c("#f0c766", "#fff2c6"), "asr" => c("#f2a24c", "#ffe0b8"), "maghrib" => c("#ff8a78", "#ffd9cc"), _ => c("#958cff", "#dcd8ff") }
        }
        _ => (art.accent, art.accent2),
    }
}
pub(crate) fn animations_on() -> bool {
    let mut on = windows::core::BOOL(1);
    unsafe { let _ = SystemParametersInfoW(SPI_GETCLIENTAREAANIMATION, 0, Some(&mut on as *mut windows::core::BOOL as _), SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0)); }
    on.as_bool()
}
/* a full-screen game, a presentation or a locked screen: not now */
pub fn quiet_now() -> bool {
    unsafe { matches!(SHQueryUserNotificationState(), Ok(QUNS_NOT_PRESENT) | Ok(QUNS_BUSY) | Ok(QUNS_RUNNING_D3D_FULL_SCREEN) | Ok(QUNS_PRESENTATION_MODE)) }
}

/// Show one dhikr (by its id) in the given style. `today` is the day's count so far.
#[allow(clippy::too_many_arguments)]
pub fn show(id: &str, style: &str, light_name: &str, motion: &str, size: &str, hours: &[(f64, String)], today: u64, rep_ms: f64, auto: bool, pill_face: Option<(Img, RECT, f64, String)>) -> bool {
    let Some(hwnd) = window() else { return false };
    let now_ms = crate::now_ms();
    let ok = with(|st| -> Option<()> {
        let art = st.art.as_ref()?;
        let p = art.phrases.iter().find(|p| p.id == id).or_else(|| art.phrases.first())?;
        /* the screen and scale: the pill's, or the main screen's top */
        let (k, from_rect, anchor) = match pill_face.as_ref() {
            Some((_, r, k, place)) => (*k, Some(*r), place.clone()),
            None => (ac::dpi_of(hwnd), None, "top".to_string()),
        };
        let k = k * scale_for(size, from_rect, k);
        let words = words(art, p, k, style == "nafas")?;
        let (l, l2) = light(light_name, art, hours, now_ms);
        let (w, hh) = (((OW + 2.0 * M) * k).round() as i32, ((OH + 2.0 * M) * k).round() as i32);
        let m = M * k;
        /* the window sits so the pill's capsule and this one's start in the same place */
        let (fw, fh) = from_rect.map(|r| ((r.right - r.left) as f64, (r.bottom - r.top) as f64)).unwrap_or((192.0 * k, 38.0 * k));
        let (wx, wy) = unsafe {
            let mut wa = RECT::default();
            let _ = SystemParametersInfoW(SPI_GETWORKAREA, 0, Some(&mut wa as *mut RECT as _), SYSTEM_PARAMETERS_INFO_UPDATE_FLAGS(0));
            match from_rect {
                Some(r) => {
                    let (pcx, pcy) = ((r.left + r.right) as f64 / 2.0, (r.top + r.bottom) as f64 / 2.0);
                    let mon = MonitorFromPoint(POINT { x: pcx as i32, y: pcy as i32 }, MONITOR_DEFAULTTONEAREST);
                    let mut mi = MONITORINFO { cbSize: std::mem::size_of::<MONITORINFO>() as u32, ..Default::default() };
                    let _ = GetMonitorInfoW(mon, &mut mi);
                    wa = mi.rcWork;
                    let (x, y) = match anchor.as_str() {
                        "top" => (pcx - w as f64 / 2.0, r.top as f64 - m),
                        "corner" => (r.right as f64 + m - w as f64, r.bottom as f64 + m - hh as f64),
                        _ => (pcx - w as f64 / 2.0, pcy - hh as f64 / 2.0),
                    };
                    let x = x.clamp(wa.left as f64 - m, (wa.right - w) as f64 + m);
                    let y = if anchor == "top" { y } else { y.clamp(wa.top as f64 - m, (wa.bottom - hh) as f64 + m) };
                    (x.round() as i32, y.round() as i32)
                }
                None => (((wa.left + wa.right) as f64 / 2.0 - w as f64 / 2.0).round() as i32, wa.top + (6.0 * k) as i32 - m as i32),
            }
        };
        unsafe { let _ = SetWindowPos(hwnd, Some(HWND_TOPMOST), wx, wy, w, hh, SWP_NOACTIVATE | SWP_SHOWWINDOW); }
        st.k = k; st.w = w; st.hh = hh; st.geo = None;
        let still = !animations_on();
        let now = Instant::now();
        st.show = Some(Show {
            style: style_of(style), gentle: motion == "gentle", still,
            l, l2, words, id: p.id.clone(),
            face: pill_face.map(|f| f.0), from: (fw, fh, fh / 2.0), anchor,
            t0: now, last: now, t: 0.0, held: 0.0, closing: None, counted: None,
            hover: false, on_x: false, on_ring: false, tracking: false, today, last_sig: None, calm: false, fill: 0.0, at: (0.0, 0.0), part: 0.0, burst: None, ticked: 0.0, swap: None, wheel: 0, rep: rep_ms.max(325.0), pace: None, auto,
        });
        unsafe { SetTimer(Some(hwnd), FRAME, 16, None); }
        frame(st);
        Some(())
    }).flatten();
    ok.is_some()
}
