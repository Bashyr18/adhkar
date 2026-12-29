//! Non-activating floating recitation capsule rendered with UpdateLayeredWindow (32-bit
//! premultiplied BGRA) for crisp anti-aliased edges, soft drop shadow, glass rim, Light/Dark
//! theme awareness, hover feedback, and recitation-synced audio wave bars.
use adhkar_common::{self as ac, h};
use std::cell::RefCell;
use std::time::Instant;
use windows::core::PCWSTR;
use windows::Win32::{
    Foundation::*, Graphics::Gdi::*, System::LibraryLoader::GetModuleHandleW,
    UI::Input::KeyboardAndMouse::*, UI::WindowsAndMessaging::*,
};

const TIMER_WAVE: usize = 1;
const WM_MOUSELEAVE: u32 = 0x02A3;
const COMPACT_W: f64 = 186.0;
const EXPANDED_W: f64 = 316.0;
const BAR_H: f64 = 46.0;
const PAD: f64 = 14.0; // soft shadow gutter around the capsule

#[derive(Clone)]
struct Remote {
    hwnd: HWND,
    on: bool,
    playing: bool,
    ar: bool,
    open: bool,
    hidden: bool,
    dark: bool,
    accent: u32,
    verse: String,
    page: i32,
    dragging: bool,
    moved: bool,
    down: POINT,
    win0: POINT,
    hover: i32,
    tracking: bool,
    phase: u32,
    timer_on: bool,
    anchor_right: bool,
    live_wave: [f32; 9],
    live_at: Option<Instant>,
}

impl Default for Remote {
    fn default() -> Self {
        Self {
            hwnd: HWND::default(),
            on: false,
            playing: false,
            ar: false,
            open: false,
            hidden: false,
            dark: true,
            accent: 0xf1d59e,
            verse: String::new(),
            page: 0,
            dragging: false,
            moved: false,
            down: POINT::default(),
            win0: POINT::default(),
            hover: -1,
            tracking: false,
            phase: 0,
            timer_on: false,
            anchor_right: true,
            live_wave: [0.0; 9],
            live_at: None,
        }
    }
}

thread_local! { static STATE: RefCell<Remote> = RefCell::new(Remote::default()); }

pub fn update(on: bool, playing: bool, color: String, ar: bool, verse: String, page: i32) {
    STATE.with(|cell| {
        let mut s = cell.borrow_mut();
        s.on = on;
        s.playing = playing;
        s.ar = ar;
        s.verse = verse;
        s.page = page.max(0);
        s.accent = u32::from_str_radix(color.trim_start_matches('#'), 16).unwrap_or(0xf1d59e);
        if !on || !playing {
            s.live_at = None;
            s.live_wave = [0.0; 9];
        }
        if !on {
            s.open = false;
            s.hidden = false;
            s.page = 0;
            s.hover = -1;
        }
    });
    refresh();
}

pub fn set_wave(levels: [f32; 9]) {
    let hwnd = STATE.with(|cell| {
        let mut s = cell.borrow_mut();
        if !s.on || !s.playing || s.open || s.hidden {
            return HWND::default();
        }
        for (slot, &lvl) in s.live_wave.iter_mut().zip(levels.iter()) {
            let target = lvl.clamp(0.0, 1.0);
            *slot = *slot * 0.35 + target * 0.65;
        }
        s.live_at = Some(Instant::now());
        s.hwnd
    });
    if !hwnd.is_invalid() {
        render(hwnd);
    }
}

pub fn close() {
    unsafe {
        let hwnd = STATE.with(|cell| {
            let mut s = cell.borrow_mut();
            let h = s.hwnd;
            s.hwnd = HWND::default();
            s.on = false;
            s.playing = false;
            s.open = false;
            s.timer_on = false;
            s.hover = -1;
            h
        });
        if !hwnd.is_invalid() {
            let _ = KillTimer(Some(hwnd), TIMER_WAVE);
            let _ = DestroyWindow(hwnd);
        }
    }
}

fn sync_timer(hwnd: HWND, want: bool) {
    if hwnd.is_invalid() {
        return;
    }
    let changed = STATE.with(|cell| {
        let mut s = cell.borrow_mut();
        if s.timer_on == want {
            false
        } else {
            s.timer_on = want;
            true
        }
    });
    if changed {
        unsafe {
            if want {
                let _ = SetTimer(Some(hwnd), TIMER_WAVE, 120, None);
            } else {
                let _ = KillTimer(Some(hwnd), TIMER_WAVE);
            }
        }
    }
}

pub fn refresh() {
    unsafe {
        let Some(a) = crate::app() else { return };
        let front = GetForegroundWindow() == a.hwnd
            && IsWindowVisible(a.hwnd).as_bool()
            && !IsIconic(a.hwnd).as_bool();
        let dark = a.dark.get();
        let (mut hwnd, on, playing, open, hidden, anchor_right) = STATE.with(|cell| {
            let mut s = cell.borrow_mut();
            s.dark = dark;
            if front {
                s.hidden = false;
                s.hover = -1;
            }
            (s.hwnd, s.on, s.playing, s.open, s.hidden, s.anchor_right)
        });
        if !on || front || hidden {
            sync_timer(hwnd, false);
            if !hwnd.is_invalid() {
                let _ = ShowWindow(hwnd, SW_HIDE);
            }
            return;
        }
        if hwnd.is_invalid() {
            let Ok(inst) = GetModuleHandleW(None) else {
                return;
            };
            let class = h("AdhkarRecitationRemote");
            RegisterClassExW(&WNDCLASSEXW {
                cbSize: std::mem::size_of::<WNDCLASSEXW>() as u32,
                lpfnWndProc: Some(proc),
                hInstance: inst.into(),
                hCursor: LoadCursorW(None, IDC_HAND).unwrap_or_default(),
                lpszClassName: PCWSTR(class.as_ptr()),
                ..Default::default()
            });
            let mut mi = MONITORINFO {
                cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                ..Default::default()
            };
            let _ = GetMonitorInfoW(MonitorFromWindow(a.hwnd, MONITOR_DEFAULTTONEAREST), &mut mi);
            let Ok(created) = CreateWindowExW(
                WS_EX_TOPMOST | WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW | WS_EX_LAYERED,
                &class,
                &h("Adhkar • Recitation"),
                WS_POPUP,
                mi.rcWork.right - 240,
                mi.rcWork.bottom - 130,
                1,
                1,
                None,
                None,
                Some(inst.into()),
                None,
            ) else {
                return;
            };
            hwnd = created;
            STATE.with(|cell| cell.borrow_mut().hwnd = hwnd);
        }
        let dpi = ac::dpi_of(hwnd);
        let pad_px = (PAD * dpi).round() as i32;
        let h_px = (BAR_H * dpi).round() as i32 + pad_px * 2;
        let w_px = ((if open { EXPANDED_W } else { COMPACT_W }) * dpi).round() as i32 + pad_px * 2;
        let mut r = RECT::default();
        let _ = GetWindowRect(hwnd, &mut r);
        let mut mi = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if !GetMonitorInfoW(MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST), &mut mi).as_bool() {
            return;
        }
        let m = mi.rcWork;
        let old_w = (r.right - r.left).max(1);
        let base_x = if anchor_right && old_w > 20 && old_w != w_px {
            r.right - w_px
        } else {
            r.left
        };
        let x = base_x
            .min(m.right - w_px + pad_px - 10)
            .max(m.left - pad_px + 10);
        let y = r
            .top
            .min(m.bottom - h_px + pad_px - 10)
            .max(m.top - pad_px + 10);
        let _ = SetWindowPos(
            hwnd,
            Some(HWND_TOPMOST),
            x,
            y,
            w_px,
            h_px,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
        render(hwnd);
        sync_timer(hwnd, playing && !open);
    }
}

/* ---------- 32-bit premultiplied BGRA anti-aliased software renderer ---------- */

#[inline]
fn rgb_f(c: u32) -> [f32; 3] {
    [
        ((c >> 16) & 0xff) as f32,
        ((c >> 8) & 0xff) as f32,
        (c & 0xff) as f32,
    ]
}

fn luma(color: u32) -> u32 {
    let r = (color >> 16) & 0xff;
    let g = (color >> 8) & 0xff;
    let b = color & 0xff;
    (299 * r + 587 * g + 114 * b) / 1000
}

struct Canvas {
    w: i32,
    h: i32,
    px: Vec<u8>, // BGRA premultiplied
}

impl Canvas {
    fn new(w: i32, h: i32) -> Self {
        Self {
            w,
            h,
            px: vec![0u8; (w * h * 4) as usize],
        }
    }

    #[inline]
    fn blend(&mut self, x: i32, y: i32, rgb: [f32; 3], alpha: f32) {
        if x < 0 || y < 0 || x >= self.w || y >= self.h || alpha <= 0.001 {
            return;
        }
        let a = alpha.clamp(0.0, 1.0);
        let inv = 1.0 - a;
        let idx = ((y * self.w + x) * 4) as usize;
        let b = rgb[2] * a + self.px[idx] as f32 * inv;
        let g = rgb[1] * a + self.px[idx + 1] as f32 * inv;
        let r = rgb[0] * a + self.px[idx + 2] as f32 * inv;
        let da = a * 255.0 + self.px[idx + 3] as f32 * inv;
        self.px[idx] = b.round().clamp(0.0, 255.0) as u8;
        self.px[idx + 1] = g.round().clamp(0.0, 255.0) as u8;
        self.px[idx + 2] = r.round().clamp(0.0, 255.0) as u8;
        self.px[idx + 3] = da.round().clamp(0.0, 255.0) as u8;
    }

    fn sd_rrect(px: f32, py: f32, cx: f32, cy: f32, hw: f32, hh: f32, r: f32) -> f32 {
        let qx = (px - cx).abs() - (hw - r);
        let qy = (py - cy).abs() - (hh - r);
        let ox = qx.max(0.0);
        let oy = qy.max(0.0);
        (ox * ox + oy * oy).sqrt() + qx.max(qy).min(0.0) - r
    }

    #[allow(clippy::too_many_arguments)]
    fn fill_rrect(&mut self, x0: f32, y0: f32, x1: f32, y1: f32, r: f32, rgb: [f32; 3], alpha: f32) {
        let cx = (x0 + x1) * 0.5;
        let cy = (y0 + y1) * 0.5;
        let hw = (x1 - x0) * 0.5;
        let hh = (y1 - y0) * 0.5;
        let r = r.min(hw).min(hh);
        let ix0 = (x0.floor() as i32 - 1).max(0);
        let iy0 = (y0.floor() as i32 - 1).max(0);
        let ix1 = (x1.ceil() as i32 + 1).min(self.w - 1);
        let iy1 = (y1.ceil() as i32 + 1).min(self.h - 1);
        for y in iy0..=iy1 {
            for x in ix0..=ix1 {
                let d = Self::sd_rrect(x as f32 + 0.5, y as f32 + 0.5, cx, cy, hw, hh, r);
                let cov = (0.5 - d).clamp(0.0, 1.0);
                if cov > 0.0 {
                    self.blend(x, y, rgb, alpha * cov);
                }
            }
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn fill_rrect_grad(
        &mut self,
        x0: f32,
        y0: f32,
        x1: f32,
        y1: f32,
        r: f32,
        top_rgb: [f32; 3],
        bot_rgb: [f32; 3],
        alpha: f32,
    ) {
        let cx = (x0 + x1) * 0.5;
        let cy = (y0 + y1) * 0.5;
        let hw = (x1 - x0) * 0.5;
        let hh = (y1 - y0) * 0.5;
        let r = r.min(hw).min(hh);
        let span = (y1 - y0).max(1.0);
        let ix0 = (x0.floor() as i32 - 1).max(0);
        let iy0 = (y0.floor() as i32 - 1).max(0);
        let ix1 = (x1.ceil() as i32 + 1).min(self.w - 1);
        let iy1 = (y1.ceil() as i32 + 1).min(self.h - 1);
        for y in iy0..=iy1 {
            let t = ((y as f32 + 0.5 - y0) / span).clamp(0.0, 1.0);
            let rgb = [
                top_rgb[0] + (bot_rgb[0] - top_rgb[0]) * t,
                top_rgb[1] + (bot_rgb[1] - top_rgb[1]) * t,
                top_rgb[2] + (bot_rgb[2] - top_rgb[2]) * t,
            ];
            for x in ix0..=ix1 {
                let d = Self::sd_rrect(x as f32 + 0.5, y as f32 + 0.5, cx, cy, hw, hh, r);
                let cov = (0.5 - d).clamp(0.0, 1.0);
                if cov > 0.0 {
                    self.blend(x, y, rgb, alpha * cov);
                }
            }
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn stroke_rrect(&mut self, x0: f32, y0: f32, x1: f32, y1: f32, r: f32, width: f32, rgb: [f32; 3], alpha: f32) {
        let cx = (x0 + x1) * 0.5;
        let cy = (y0 + y1) * 0.5;
        let hw = (x1 - x0) * 0.5;
        let hh = (y1 - y0) * 0.5;
        let r = r.min(hw).min(hh);
        let half = width * 0.5;
        let pad = (width + 2.0).ceil() as i32;
        let ix0 = (x0.floor() as i32 - pad).max(0);
        let iy0 = (y0.floor() as i32 - pad).max(0);
        let ix1 = (x1.ceil() as i32 + pad).min(self.w - 1);
        let iy1 = (y1.ceil() as i32 + pad).min(self.h - 1);
        for y in iy0..=iy1 {
            for x in ix0..=ix1 {
                let d = Self::sd_rrect(x as f32 + 0.5, y as f32 + 0.5, cx, cy, hw, hh, r).abs();
                let cov = (half + 0.5 - d).clamp(0.0, 1.0);
                if cov > 0.0 {
                    self.blend(x, y, rgb, alpha * cov);
                }
            }
        }
    }

    fn fill_circle(&mut self, cx: f32, cy: f32, r: f32, rgb: [f32; 3], alpha: f32) {
        let ix0 = ((cx - r - 1.5).floor() as i32).max(0);
        let iy0 = ((cy - r - 1.5).floor() as i32).max(0);
        let ix1 = ((cx + r + 1.5).ceil() as i32).min(self.w - 1);
        let iy1 = ((cy + r + 1.5).ceil() as i32).min(self.h - 1);
        for y in iy0..=iy1 {
            for x in ix0..=ix1 {
                let dx = x as f32 + 0.5 - cx;
                let dy = y as f32 + 0.5 - cy;
                let d = (dx * dx + dy * dy).sqrt() - r;
                let cov = (0.5 - d).clamp(0.0, 1.0);
                if cov > 0.0 {
                    self.blend(x, y, rgb, alpha * cov);
                }
            }
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn draw_line(&mut self, x0: f32, y0: f32, x1: f32, y1: f32, width: f32, rgb: [f32; 3], alpha: f32) {
        let half = width * 0.5;
        let pad = half + 1.5;
        let ix0 = (x0.min(x1) - pad).floor().max(0.0) as i32;
        let iy0 = (y0.min(y1) - pad).floor().max(0.0) as i32;
        let ix1 = (x0.max(x1) + pad).ceil().min((self.w - 1) as f32) as i32;
        let iy1 = (y0.max(y1) + pad).ceil().min((self.h - 1) as f32) as i32;
        let dx = x1 - x0;
        let dy = y1 - y0;
        let len2 = (dx * dx + dy * dy).max(1e-6);
        for y in iy0..=iy1 {
            for x in ix0..=ix1 {
                let px = x as f32 + 0.5;
                let py = y as f32 + 0.5;
                let t = (((px - x0) * dx + (py - y0) * dy) / len2).clamp(0.0, 1.0);
                let nx = x0 + t * dx;
                let ny = y0 + t * dy;
                let d = ((px - nx) * (px - nx) + (py - ny) * (py - ny)).sqrt();
                let cov = (half + 0.5 - d).clamp(0.0, 1.0);
                if cov > 0.0 {
                    self.blend(x, y, rgb, alpha * cov);
                }
            }
        }
    }

    fn fill_tri(&mut self, p0: (f32, f32), p1: (f32, f32), p2: (f32, f32), rgb: [f32; 3], alpha: f32) {
        let ix0 = p0.0.min(p1.0).min(p2.0).floor().max(0.0) as i32 - 1;
        let iy0 = p0.1.min(p1.1).min(p2.1).floor().max(0.0) as i32 - 1;
        let ix1 = (p0.0.max(p1.0).max(p2.0).ceil() as i32 + 1).min(self.w - 1);
        let iy1 = (p0.1.max(p1.1).max(p2.1).ceil() as i32 + 1).min(self.h - 1);
        let edge = |a: (f32, f32), b: (f32, f32), p: (f32, f32)| -> f32 {
            (p.0 - a.0) * (b.1 - a.1) - (p.1 - a.1) * (b.0 - a.0)
        };
        let area = edge(p0, p1, p2);
        let sign = if area >= 0.0 { 1.0 } else { -1.0 };
        let l0 = ((p1.0 - p0.0).hypot(p1.1 - p0.1)).max(1e-4);
        let l1 = ((p2.0 - p1.0).hypot(p2.1 - p1.1)).max(1e-4);
        let l2 = ((p0.0 - p2.0).hypot(p0.1 - p2.1)).max(1e-4);
        for y in iy0.max(0)..=iy1 {
            for x in ix0.max(0)..=ix1 {
                let p = (x as f32 + 0.5, y as f32 + 0.5);
                let d0 = edge(p0, p1, p) * sign / l0;
                let d1 = edge(p1, p2, p) * sign / l1;
                let d2 = edge(p2, p0, p) * sign / l2;
                let d = d0.min(d1).min(d2);
                let cov = (d + 0.5).clamp(0.0, 1.0);
                if cov > 0.0 {
                    self.blend(x, y, rgb, alpha * cov);
                }
            }
        }
    }

    #[allow(clippy::too_many_arguments)]
    fn draw_capsule_shadow(&mut self, x0: f32, y0: f32, x1: f32, y1: f32, r: f32, dpi: f32, dark: bool) {
        let cx = (x0 + x1) * 0.5;
        let cy = (y0 + y1) * 0.5 + 3.0 * dpi;
        let hw = (x1 - x0) * 0.5;
        let hh = (y1 - y0) * 0.5;
        let spread = 11.5 * dpi;
        let max_a = if dark { 0.42 } else { 0.22 };
        let sh_rgb = if dark { [0.0, 0.0, 0.0] } else { [34.0, 26.0, 16.0] };
        for y in 0..self.h {
            for x in 0..self.w {
                let d = Self::sd_rrect(x as f32 + 0.5, y as f32 + 0.5, cx, cy, hw, hh, r);
                if d < spread {
                    let t = (1.0 - (d.max(0.0) / spread)).clamp(0.0, 1.0);
                    let a = t * t * max_a;
                    if a > 0.002 {
                        self.blend(x, y, sh_rgb, a);
                    }
                }
            }
        }
    }
}

fn mix_rgb(a: [f32; 3], b: [f32; 3], t: f32) -> [f32; 3] {
    let t = t.clamp(0.0, 1.0);
    [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

fn draw_play_disc(c: &mut Canvas, cx: f32, cy: f32, r: f32, accent: u32, playing: bool, hovered: bool) {
    let acc = rgb_f(accent);
    if hovered {
        c.fill_circle(cx, cy, r + 2.4, acc, 0.22);
    }
    let lit = mix_rgb(acc, [255.0, 255.0, 255.0], if hovered { 0.24 } else { 0.14 });
    c.fill_rrect_grad(cx - r, cy - r, cx + r, cy + r, r, lit, acc, 1.0);
    let fg = rgb_f(if luma(accent) > 148 { 0x10131c } else { 0xfaf7f0 });
    if playing {
        let bw = (r * 0.21).max(2.0);
        let bh = (r * 0.39).max(4.0);
        let gap = (r * 0.15).max(1.7);
        c.fill_rrect(cx - gap - bw, cy - bh, cx - gap, cy + bh, bw * 0.48, fg, 1.0);
        c.fill_rrect(cx + gap, cy - bh, cx + gap + bw, cy + bh, bw * 0.48, fg, 1.0);
    } else {
        let s = (r * 0.41).max(4.2);
        c.fill_tri((cx - s * 0.52, cy - s), (cx + s * 0.94, cy), (cx - s * 0.52, cy + s), fg, 1.0);
    }
}

/* 2x supersampled crisp typography composited onto premultiplied Canvas (zero ClearType fringing or grain) */
#[allow(clippy::too_many_arguments)]
unsafe fn draw_label(c: &mut Canvas, text: &str, left: i32, top: i32, right: i32, bottom: i32, dpi: f32, rgb: [f32; 3]) {
    let tw = (right - left).max(1);
    let th = (bottom - top).max(1);
    let sw = tw * 2;
    let sh = th * 2;
    let bi = BITMAPINFO {
        bmiHeader: BITMAPINFOHEADER {
            biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
            biWidth: sw,
            biHeight: -sh,
            biPlanes: 1,
            biBitCount: 32,
            biCompression: BI_RGB.0,
            ..Default::default()
        },
        ..Default::default()
    };
    let mut bits: *mut core::ffi::c_void = std::ptr::null_mut();
    let dc = CreateCompatibleDC(None);
    let Ok(dib) = CreateDIBSection(Some(dc), &bi, DIB_RGB_COLORS, &mut bits, None, 0) else {
        let _ = DeleteDC(dc);
        return;
    };
    let old_b = SelectObject(dc, dib.into());
    std::ptr::write_bytes(bits as *mut u8, 0, (sw * sh * 4) as usize);

    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, COLORREF(0x00ffffff));
    let font = CreateFontW(
        -(26.0 * dpi) as i32,
        0,
        0,
        0,
        600,
        0,
        0,
        0,
        DEFAULT_CHARSET,
        OUT_DEFAULT_PRECIS,
        CLIP_DEFAULT_PRECIS,
        ANTIALIASED_QUALITY,
        0,
        &h("Segoe UI"),
    );
    let old_f = SelectObject(dc, font.into());
    let mut tr = RECT { left: 0, top: 0, right: sw, bottom: sh };
    let mut wide: Vec<u16> = text.encode_utf16().collect();
    DrawTextW(dc, &mut wide, &mut tr, DT_CENTER | DT_VCENTER | DT_SINGLELINE | DT_NOPREFIX);
    let _ = GdiFlush();

    let src = std::slice::from_raw_parts(bits as *const u8, (sw * sh * 4) as usize);
    let sample = |sx: i32, sy: i32| -> f32 {
        let idx = ((sy * sw + sx) * 4) as usize;
        (src[idx] as f32 * 0.114 + src[idx + 1] as f32 * 0.587 + src[idx + 2] as f32 * 0.299) / 255.0
    };
    for y in 0..th {
        for x in 0..tw {
            let cov = (sample(x * 2, y * 2)
                + sample(x * 2 + 1, y * 2)
                + sample(x * 2, y * 2 + 1)
                + sample(x * 2 + 1, y * 2 + 1))
                * 0.25;
            if cov > 0.01 {
                c.blend(left + x, top + y, rgb, cov);
            }
        }
    }

    SelectObject(dc, old_f);
    SelectObject(dc, old_b);
    let _ = DeleteObject(font.into());
    let _ = DeleteObject(dib.into());
    let _ = DeleteDC(dc);
}

fn hit_zone(raw_x: i32, raw_y: i32, w_px: i32, h_px: i32, pad_px: i32, open: bool, ar: bool) -> i32 {
    let bw = (w_px - pad_px * 2).max(1);
    let bh = (h_px - pad_px * 2).max(1);
    let rx = raw_x - pad_px;
    let ry = raw_y - pad_px;
    if rx < 0 || rx >= bw || ry < 0 || ry >= bh {
        return -1;
    }
    let x = if ar { bw - 1 - rx } else { rx };
    if !open {
        if x < bh { 0 } else { 1 }
    } else {
        ((x * 7) / bw).clamp(0, 6)
    }
}

fn wave_heights(playing: bool, phase: u32, live: Option<&[f32; 9]>) -> [f32; 9] {
    if !playing {
        return [1.6; 9];
    }
    const ENV: [f32; 9] = [0.46, 0.68, 0.86, 0.96, 1.0, 0.96, 0.86, 0.68, 0.46];
    if let Some(lv) = live {
        let mut out = [1.6f32; 9];
        for i in 0..9 {
            out[i] = (1.6 + lv[i].clamp(0.0, 1.0) * 9.8 * ENV[i]).clamp(1.6, 11.4);
        }
        return out;
    }
    const BASE: [f32; 9] = [3.0, 5.2, 7.6, 9.2, 10.2, 8.8, 7.0, 4.8, 3.0];
    const WAVE: [f32; 12] = [0.0, 1.6, 2.4, 1.6, 0.0, -1.6, -2.2, -1.5, -0.6, 0.8, 1.8, 0.9];
    let mut out = [1.6f32; 9];
    for i in 0..9 {
        let idx = ((phase as usize) + i * 2) % WAVE.len();
        out[i] = (BASE[i] + WAVE[idx] * ENV[i]).clamp(1.6, 11.4);
    }
    out
}

fn render(hwnd: HWND) {
    if hwnd.is_invalid() {
        return;
    }
    unsafe {
        let mut wr = RECT::default();
        if GetWindowRect(hwnd, &mut wr).is_err() {
            return;
        }
        let w_px = (wr.right - wr.left).max(1);
        let h_px = (wr.bottom - wr.top).max(1);
        let dpi = ac::dpi_of(hwnd) as f32;
        let pad = (PAD * dpi as f64).round() as f32;
        let s = STATE.with(|c| c.borrow().clone());

        let mut c = Canvas::new(w_px, h_px);
        let x0 = pad;
        let y0 = pad;
        let x1 = w_px as f32 - pad;
        let y1 = h_px as f32 - pad;
        let bw = (x1 - x0).max(1.0);
        let bh = (y1 - y0).max(1.0);
        let rad = bh * 0.5;
        let cy = (y0 + y1) * 0.5;
        let lx = |px: f32| if s.ar { x1 - px } else { x0 + px };

        let bg_top = rgb_f(if s.dark { 0x171a24 } else { 0xfcfaf4 });
        let bg_bot = rgb_f(if s.dark { 0x0d0f16 } else { 0xf1ebe0 });
        let fg_rgb = rgb_f(if s.dark { 0xf6f3ec } else { 0x241e15 });
        let ic_rgb = rgb_f(if s.dark { 0xeae6de } else { 0x382f22 });
        let hov_rgb = rgb_f(if s.dark { 0x252b3b } else { 0xe9e1d1 });
        let acc_rgb = rgb_f(s.accent);
        let rim_rgb = if s.dark {
            mix_rgb([255.0, 255.0, 255.0], acc_rgb, 0.42)
        } else {
            mix_rgb([90.0, 74.0, 52.0], acc_rgb, 0.55)
        };

        c.draw_capsule_shadow(x0, y0, x1, y1, rad, dpi, s.dark);
        c.fill_rrect_grad(x0, y0, x1, y1, rad, bg_top, bg_bot, if s.dark { 0.95 } else { 0.97 });
        // Ultra-sleek hairline glass rim (no thick bright stroke)
        c.stroke_rrect(
            x0 + 0.5 * dpi,
            y0 + 0.5 * dpi,
            x1 - 0.5 * dpi,
            y1 - 0.5 * dpi,
            rad - 0.5 * dpi,
            0.85 * dpi,
            rim_rgb,
            if s.dark { 0.24 } else { 0.26 },
        );

        if !s.open {
            if s.hover == 1 {
                let hx0 = if s.ar { x0 + 4.0 * dpi } else { x0 + bh };
                let hx1 = if s.ar { x1 - bh } else { x1 - 4.0 * dpi };
                c.fill_rrect(hx0, y0 + 4.0 * dpi, hx1, y1 - 4.0 * dpi, (bh - 8.0 * dpi) * 0.5, hov_rgb, 0.65);
            }

            draw_play_disc(
                &mut c,
                lx(bh * 0.5 + 1.5 * dpi),
                cy,
                14.0 * dpi,
                s.accent,
                s.playing,
                s.hover == 0,
            );

            let live_ok = s.live_at.is_some_and(|t| t.elapsed().as_millis() < 450);
            let heights = wave_heights(s.playing, s.phase, if live_ok { Some(&s.live_wave) } else { None });
            let bar_w = 1.65 * dpi;
            let pitch = 3.85 * dpi;
            let start_x = bh + 10.0 * dpi;
            for (i, bh_val) in heights.iter().enumerate() {
                let half_h = (*bh_val * dpi).max(1.35 * dpi);
                let bx = lx(start_x + i as f32 * pitch);
                let norm = ((bh_val - 1.6) / 9.8).clamp(0.0, 1.0);
                let bar_col = mix_rgb(acc_rgb, fg_rgb, norm * 0.35);
                let bar_a = if s.playing { 0.62 + norm * 0.36 } else { 0.45 };
                c.fill_rrect(
                    bx - bar_w * 0.5,
                    cy - half_h,
                    bx + bar_w * 0.5,
                    cy + half_h,
                    bar_w * 0.5,
                    bar_col,
                    bar_a,
                );
            }

            let text = if s.verse.is_empty() { "···" } else { s.verse.as_str() };
            let (tl, tr) = if s.ar {
                ((x0 + 10.0 * dpi) as i32, (x1 - bh - 48.0 * dpi) as i32)
            } else {
                ((x0 + bh + 48.0 * dpi) as i32, (x1 - 10.0 * dpi) as i32)
            };
            draw_label(&mut c, text, tl, y0 as i32, tr, y1 as i32, dpi, fg_rgb);
        } else {
            let step = bw / 7.0;
            let slot_cx = |i: i32| lx((i as f32 + 0.5) * step);

            if (0..=6).contains(&s.hover) && s.hover != 2 {
                c.fill_circle(slot_cx(s.hover), cy, 15.0 * dpi, hov_rgb, 0.78);
            }

            let stroke = 1.45 * dpi;
            let d = 4.2 * dpi;
            // 0: collapse chevron
            let c0 = slot_cx(0);
            c.draw_line(c0 - d, cy + d * 0.45, c0, cy - d * 0.48, stroke, ic_rgb, 0.82);
            c.draw_line(c0, cy - d * 0.48, c0 + d, cy + d * 0.45, stroke, ic_rgb, 0.82);

            // 6: dismiss X
            let c6 = slot_cx(6);
            c.draw_line(c6 - d, cy - d, c6 + d, cy + d, stroke, ic_rgb, 0.78);
            c.draw_line(c6 - d, cy + d, c6 + d, cy - d, stroke, ic_rgb, 0.78);

            // 1: prev, 3: next
            let s_ic = 4.8 * dpi;
            for (slot, dir) in [(1, -1.0f32), (3, 1.0f32)] {
                let cx = slot_cx(slot);
                let fdir = if s.ar { -dir } else { dir };
                c.fill_tri(
                    (cx - fdir * s_ic, cy - s_ic),
                    (cx + fdir * (s_ic - 1.0), cy),
                    (cx - fdir * s_ic, cy + s_ic),
                    ic_rgb,
                    0.95,
                );
                let bx = cx + fdir * s_ic;
                c.fill_rrect(bx - 0.85 * dpi, cy - s_ic, bx + 0.85 * dpi, cy + s_ic, 0.8 * dpi, ic_rgb, 0.95);
            }

            // 2: play/pause disc
            draw_play_disc(&mut c, slot_cx(2), cy, 14.0 * dpi, s.accent, s.playing, s.hover == 2);

            // 4: stop rounded square
            let c4 = slot_cx(4);
            c.fill_rrect(c4 - 4.6 * dpi, cy - 4.6 * dpi, c4 + 4.6 * dpi, cy + 4.6 * dpi, 2.0 * dpi, acc_rgb, 0.92);

            // 5: subtle open-page soft pill + diagonal arrow (no harsh outline)
            let c5 = slot_cx(5);
            let pr = 12.2 * dpi;
            c.fill_circle(c5, cy, pr, acc_rgb, if s.hover == 5 { 0.24 } else { 0.13 });
            c.stroke_rrect(c5 - pr, cy - pr, c5 + pr, cy + pr, pr, 0.85 * dpi, acc_rgb, 0.36);
            let ad = 3.8 * dpi;
            let fdir = if s.ar { -1.0f32 } else { 1.0f32 };
            c.draw_line(c5 - fdir * ad, cy + ad, c5 + fdir * ad, cy - ad, stroke, acc_rgb, 0.95);
            c.draw_line(c5, cy - ad, c5 + fdir * ad, cy - ad, stroke, acc_rgb, 0.95);
            c.draw_line(c5 + fdir * ad, cy - ad, c5 + fdir * ad, cy, stroke, acc_rgb, 0.95);
        }

        // Upload premultiplied BGRA bitmap via UpdateLayeredWindow
        let bi = BITMAPINFO {
            bmiHeader: BITMAPINFOHEADER {
                biSize: std::mem::size_of::<BITMAPINFOHEADER>() as u32,
                biWidth: w_px,
                biHeight: -h_px,
                biPlanes: 1,
                biBitCount: 32,
                biCompression: BI_RGB.0,
                ..Default::default()
            },
            ..Default::default()
        };
        let mut bits: *mut core::ffi::c_void = std::ptr::null_mut();
        let mem = CreateCompatibleDC(None);
        if let Ok(dib) = CreateDIBSection(Some(mem), &bi, DIB_RGB_COLORS, &mut bits, None, 0) {
            std::ptr::copy_nonoverlapping(c.px.as_ptr(), bits as *mut u8, c.px.len());
            let old = SelectObject(mem, dib.into());
            let dst = POINT { x: wr.left, y: wr.top };
            let sz = SIZE { cx: w_px, cy: h_px };
            let src = POINT { x: 0, y: 0 };
            let blend = BLENDFUNCTION {
                BlendOp: AC_SRC_OVER as u8,
                BlendFlags: 0,
                SourceConstantAlpha: 255,
                AlphaFormat: AC_SRC_ALPHA as u8,
            };
            let _ = UpdateLayeredWindow(
                hwnd,
                None,
                Some(&dst),
                Some(&sz),
                Some(mem),
                Some(&src),
                COLORREF(0),
                Some(&blend),
                ULW_ALPHA,
            );
            SelectObject(mem, old);
            let _ = DeleteObject(dib.into());
        }
        let _ = DeleteDC(mem);
    }
}

extern "system" fn proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    unsafe {
        let mut r = RECT::default();
        let _ = GetClientRect(hwnd, &mut r);
        let h_px = r.bottom.max(1);
        let w_px = r.right.max(1);
        let dpi = ac::dpi_of(hwnd);
        let pad_px = (PAD * dpi).round() as i32;

        match msg {
            WM_MOUSEACTIVATE => return LRESULT(MA_NOACTIVATE as isize),
            WM_ERASEBKGND => return LRESULT(1),
            WM_TIMER if wp.0 == TIMER_WAVE => {
                let live_recent = STATE.with(|c| {
                    let mut s = c.borrow_mut();
                    s.phase = s.phase.wrapping_add(1);
                    s.live_at.is_some_and(|t| t.elapsed().as_millis() < 260)
                });
                if !live_recent {
                    render(hwnd);
                }
                return LRESULT(0);
            }
            WM_EXITSIZEMOVE | WM_DPICHANGED | WM_DISPLAYCHANGE => {
                ac::later(refresh);
                return LRESULT(0);
            }
            WM_CLOSE => {
                STATE.with(|c| c.borrow_mut().hidden = true);
                refresh();
                return LRESULT(0);
            }
            WM_LBUTTONDOWN => {
                let mut pt = POINT::default();
                let _ = GetCursorPos(&mut pt);
                let mut wr = RECT::default();
                let _ = GetWindowRect(hwnd, &mut wr);
                STATE.with(|c| {
                    let mut s = c.borrow_mut();
                    s.dragging = true;
                    s.moved = false;
                    s.down = pt;
                    s.win0 = POINT { x: wr.left, y: wr.top };
                });
                let _ = SetCapture(hwnd);
                return LRESULT(0);
            }
            WM_MOUSEMOVE => {
                let (active, open, ar, tracking) = STATE.with(|c| {
                    let s = c.borrow();
                    (s.dragging, s.open, s.ar, s.tracking)
                });
                if active {
                    let mut pt = POINT::default();
                    let _ = GetCursorPos(&mut pt);
                    let pos = STATE.with(|c| {
                        let mut s = c.borrow_mut();
                        let dx = pt.x - s.down.x;
                        let dy = pt.y - s.down.y;
                        if s.moved || dx * dx + dy * dy > 25 {
                            s.moved = true;
                            Some((s.win0.x + dx, s.win0.y + dy))
                        } else {
                            None
                        }
                    });
                    if let Some((nx, ny)) = pos {
                        let _ = SetWindowPos(
                            hwnd,
                            Some(HWND_TOPMOST),
                            nx,
                            ny,
                            0,
                            0,
                            SWP_NOSIZE | SWP_NOACTIVATE,
                        );
                    }
                    return LRESULT(0);
                }
                if !tracking {
                    let mut tme = TRACKMOUSEEVENT {
                        cbSize: std::mem::size_of::<TRACKMOUSEEVENT>() as u32,
                        dwFlags: TME_LEAVE,
                        hwndTrack: hwnd,
                        dwHoverTime: 0,
                    };
                    let _ = TrackMouseEvent(&mut tme);
                    STATE.with(|c| c.borrow_mut().tracking = true);
                }
                let raw_x = lp.0 as i16 as i32;
                let raw_y = (lp.0 >> 16) as i16 as i32;
                let next_hover = hit_zone(raw_x, raw_y, w_px, h_px, pad_px, open, ar);
                let changed = STATE.with(|c| {
                    let mut s = c.borrow_mut();
                    if s.hover != next_hover {
                        s.hover = next_hover;
                        true
                    } else {
                        false
                    }
                });
                if changed {
                    render(hwnd);
                }
                return LRESULT(0);
            }
            WM_MOUSELEAVE => {
                let changed = STATE.with(|c| {
                    let mut s = c.borrow_mut();
                    s.tracking = false;
                    if s.hover != -1 {
                        s.hover = -1;
                        true
                    } else {
                        false
                    }
                });
                if changed {
                    render(hwnd);
                }
                return LRESULT(0);
            }
            WM_LBUTTONUP => {
                let _ = ReleaseCapture();
                let (was_moved, on, open, ar, page) = STATE.with(|c| {
                    let mut s = c.borrow_mut();
                    let m = s.moved;
                    s.dragging = false;
                    s.moved = false;
                    (m, s.on, s.open, s.ar, s.page)
                });
                if was_moved {
                    let mut wr = RECT::default();
                    let _ = GetWindowRect(hwnd, &mut wr);
                    let mut mi = MONITORINFO {
                        cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                        ..Default::default()
                    };
                    if GetMonitorInfoW(MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST), &mut mi).as_bool() {
                        let cx = (wr.left + wr.right) / 2;
                        let mid = (mi.rcWork.left + mi.rcWork.right) / 2;
                        STATE.with(|c| c.borrow_mut().anchor_right = cx >= mid);
                    }
                    ac::later(refresh);
                    return LRESULT(0);
                }
                if !on {
                    return LRESULT(0);
                }
                let raw_x = lp.0 as i16 as i32;
                let raw_y = (lp.0 >> 16) as i16 as i32;
                let zone = hit_zone(raw_x, raw_y, w_px, h_px, pad_px, open, ar);
                if zone < 0 {
                    return LRESULT(0);
                }
                let cmd = if !open {
                    if zone == 0 {
                        Some("toggle")
                    } else {
                        STATE.with(|c| {
                            let mut s = c.borrow_mut();
                            s.open = true;
                            s.hover = -1;
                        });
                        refresh();
                        None
                    }
                } else {
                    match zone {
                        0 => {
                            STATE.with(|c| {
                                let mut s = c.borrow_mut();
                                s.open = false;
                                s.hover = -1;
                            });
                            refresh();
                            None
                        }
                        1 => Some("prev"),
                        2 => Some("toggle"),
                        3 => Some("next"),
                        4 => Some("stop"),
                        5 => {
                            if let Some(a) = crate::app() {
                                a.bring();
                                if page > 0 {
                                    a.route(&format!("q/{page}"));
                                } else {
                                    a.route("quran");
                                }
                            }
                            None
                        }
                        _ => {
                            STATE.with(|c| {
                                let mut s = c.borrow_mut();
                                s.hidden = true;
                                s.hover = -1;
                            });
                            refresh();
                            None
                        }
                    }
                };
                if let Some(cmd) = cmd {
                    if let Some(a) = crate::app() {
                        a.post(&format!(
                            "window.A&&A.quran&&A.quran.sounding()&&A.kahfMedia('{cmd}')"
                        ));
                    }
                }
                return LRESULT(0);
            }
            _ => {}
        }
        DefWindowProcW(hwnd, msg, wp, lp)
    }
}

pub fn active_state() -> (bool, bool) {
    STATE.with(|c| {
        let s = c.borrow();
        (s.on, s.playing)
    })
}

#[cfg(test)]
mod tests {
    use super::{hit_zone, luma, wave_heights};

    #[test]
    fn hit_zone_mirrors_in_arabic_with_shadow_padding() {
        // Capsule 186x46 + 14px pad on each side => 214x74 total
        assert_eq!(hit_zone(4, 37, 214, 74, 14, false, false), -1);
        assert_eq!(hit_zone(24, 37, 214, 74, 14, false, false), 0);
        assert_eq!(hit_zone(130, 37, 214, 74, 14, false, false), 1);
        assert_eq!(hit_zone(190, 37, 214, 74, 14, false, true), 0);
        assert_eq!(hit_zone(34, 37, 214, 74, 14, false, true), 1);
        // Expanded 316x46 + 14px pad => 344x74
        assert_eq!(hit_zone(24, 37, 344, 74, 14, true, false), 0);
        assert_eq!(hit_zone(320, 37, 344, 74, 14, true, false), 6);
        assert_eq!(hit_zone(320, 37, 344, 74, 14, true, true), 0);
        assert_eq!(hit_zone(24, 37, 344, 74, 14, true, true), 6);
    }

    #[test]
    fn wave_respects_pause_live_levels_and_fallback() {
        assert_eq!(wave_heights(false, 0, None), [1.6; 9]);
        assert_ne!(wave_heights(true, 0, None), wave_heights(true, 2, None));
        let lv = [0.0, 0.2, 0.5, 0.8, 1.0, 0.8, 0.5, 0.2, 0.0];
        let out = wave_heights(true, 0, Some(&lv));
        assert!(out[4] > out[2] && out[2] > out[0]);
        assert!(luma(0xf1d59e) > 148);
        assert!(luma(0x2856a8) < 148);
    }
}
