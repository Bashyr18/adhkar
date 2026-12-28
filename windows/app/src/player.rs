//! Non-activating floating recitation capsule. The WebView owns playback and sequencing;
//! this window mirrors state, verse reference and accent, and forwards commands.
use adhkar_common::{self as ac, h};
use std::cell::RefCell;
use windows::core::PCWSTR;
use windows::Win32::{
    Foundation::*, Graphics::Gdi::*, System::LibraryLoader::GetModuleHandleW,
    UI::Input::KeyboardAndMouse::*, UI::WindowsAndMessaging::*,
};

#[derive(Clone, Default)]
struct Remote {
    hwnd: HWND,
    on: bool,
    playing: bool,
    ar: bool,
    open: bool,
    hidden: bool,
    accent: u32,
    verse: String,
    page: i32,
    dragging: bool,
    moved: bool,
    down: POINT,
    win0: POINT,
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
        if !on {
            s.open = false;
            s.hidden = false;
            s.page = 0;
        }
    });
    refresh();
}

pub fn refresh() {
    unsafe {
        let Some(a) = crate::app() else { return };
        let front = GetForegroundWindow() == a.hwnd
            && IsWindowVisible(a.hwnd).as_bool()
            && !IsIconic(a.hwnd).as_bool();
        let (mut hwnd, on, open, hidden) = STATE.with(|cell| {
            let mut s = cell.borrow_mut();
            if front {
                s.hidden = false;
            }
            (s.hwnd, s.on, s.open, s.hidden)
        });
        if !on || front || hidden {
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
                WS_EX_TOPMOST | WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW,
                &class,
                &h("Adhkar • Recitation"),
                WS_POPUP,
                mi.rcWork.right - 220,
                mi.rcWork.bottom - 120,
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
        let h_px = (46.0 * dpi) as i32;
        let w_px = ((if open { 304.0 } else { 174.0 }) * dpi) as i32;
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
        let x = r.left.min(m.right - w_px - 12).max(m.left + 12);
        let y = r.top.min(m.bottom - h_px - 12).max(m.top + 12);
        let _ = SetWindowPos(
            hwnd,
            Some(HWND_TOPMOST),
            x,
            y,
            w_px,
            h_px,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
        let region = CreateRoundRectRgn(0, 0, w_px + 1, h_px + 1, h_px, h_px);
        if SetWindowRgn(hwnd, Some(region), true) == 0 {
            let _ = DeleteObject(region.into());
        }
        let _ = InvalidateRect(Some(hwnd), None, false);
    }
}

unsafe fn draw_tri(dc: HDC, pts: [POINT; 3], color: u32) {
    let br = CreateSolidBrush(COLORREF(ac::rgb(color)));
    let pen = CreatePen(PS_SOLID, 1, COLORREF(ac::rgb(color)));
    let ob = SelectObject(dc, br.into());
    let op = SelectObject(dc, pen.into());
    let _ = Polygon(dc, &pts);
    SelectObject(dc, ob);
    SelectObject(dc, op);
    let _ = DeleteObject(br.into());
    let _ = DeleteObject(pen.into());
}

unsafe fn draw_play_disc(dc: HDC, cx: i32, cy: i32, r: i32, accent: u32, playing: bool) {
    let br = CreateSolidBrush(COLORREF(ac::rgb(accent)));
    let pen = CreatePen(PS_SOLID, 1, COLORREF(ac::rgb(accent)));
    let ob = SelectObject(dc, br.into());
    let op = SelectObject(dc, pen.into());
    let _ = Ellipse(dc, cx - r, cy - r, cx + r, cy + r);
    SelectObject(dc, ob);
    SelectObject(dc, op);
    let _ = DeleteObject(br.into());
    let _ = DeleteObject(pen.into());

    let dark = 0x111520u32;
    if playing {
        let bw = (r / 4).max(2);
        let bh = (r * 3 / 7).max(4);
        let gap = (r / 6).max(2);
        let b = CreateSolidBrush(COLORREF(ac::rgb(dark)));
        let l = RECT { left: cx - gap - bw, top: cy - bh, right: cx - gap, bottom: cy + bh };
        let rt = RECT { left: cx + gap, top: cy - bh, right: cx + gap + bw, bottom: cy + bh };
        FillRect(dc, &l, b);
        FillRect(dc, &rt, b);
        let _ = DeleteObject(b.into());
    } else {
        let s = (r * 3 / 7).max(4);
        draw_tri(
            dc,
            [
                POINT { x: cx - s * 2 / 3, y: cy - s },
                POINT { x: cx + s, y: cy },
                POINT { x: cx - s * 2 / 3, y: cy + s },
            ],
            dark,
        );
    }
}

extern "system" fn proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    unsafe {
        let mut r = RECT::default();
        let _ = GetClientRect(hwnd, &mut r);
        let h_px = r.bottom.max(1);
        let w_px = r.right.max(1);
        let dpi = ac::dpi_of(hwnd);

        match msg {
            WM_MOUSEACTIVATE => return LRESULT(MA_NOACTIVATE as isize),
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
                let active = STATE.with(|c| c.borrow().dragging);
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
                    ac::later(refresh);
                    return LRESULT(0);
                }
                if !on {
                    return LRESULT(0);
                }
                let raw_x = lp.0 as i16 as i32;
                let x = if ar { w_px - 1 - raw_x } else { raw_x };
                let cmd = if !open {
                    if x < h_px {
                        Some("toggle")
                    } else {
                        STATE.with(|c| c.borrow_mut().open = true);
                        refresh();
                        None
                    }
                } else {
                    let slot = (x * 7) / w_px;
                    match slot {
                        0 => {
                            STATE.with(|c| c.borrow_mut().open = false);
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
                            STATE.with(|c| c.borrow_mut().hidden = true);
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
            WM_PAINT => {
                let s = STATE.with(|c| c.borrow().clone());
                let mut ps = PAINTSTRUCT::default();
                let dc = BeginPaint(hwnd, &mut ps);

                // Obsidian capsule fill + hairline accent border
                let bg = CreateSolidBrush(COLORREF(ac::rgb(0x131722)));
                FillRect(dc, &r, bg);
                let _ = DeleteObject(bg.into());

                let rim = CreatePen(PS_SOLID, (1.5 * dpi).max(1.0) as i32, COLORREF(ac::rgb(s.accent)));
                let null_br = GetStockObject(NULL_BRUSH);
                let op = SelectObject(dc, rim.into());
                let ob = SelectObject(dc, null_br);
                let _ = RoundRect(dc, 1, 1, w_px - 1, h_px - 1, h_px - 2, h_px - 2);
                SelectObject(dc, op);
                SelectObject(dc, ob);
                let _ = DeleteObject(rim.into());

                let cy = h_px / 2;
                let lx = |px: i32| if s.ar { w_px - px } else { px };

                if !s.open {
                    // Compact capsule: circular play/pause disc + subtle bars + verse reference
                    draw_play_disc(dc, lx(h_px / 2 + (2.0 * dpi) as i32), cy, (14.5 * dpi) as i32, s.accent, s.playing);

                    let heights = if s.playing { [4, 9, 13, 8, 11, 6, 4] } else { [2, 2, 2, 2, 2, 2, 2] };
                    let bw = (2.2 * dpi).max(2.0) as i32;
                    let pitch = (4.6 * dpi).max(4.0) as i32;
                    let start_x = h_px + (12.0 * dpi) as i32;
                    let bar_br = CreateSolidBrush(COLORREF(ac::rgb(s.accent)));
                    for (i, bh) in heights.iter().enumerate() {
                        let bh_px = (*bh as f64 * dpi) as i32;
                        let bx = lx(start_x + i as i32 * pitch);
                        let rc = RECT { left: bx - bw / 2, top: cy - bh_px, right: bx + bw / 2 + 1, bottom: cy + bh_px };
                        FillRect(dc, &rc, bar_br);
                    }
                    let _ = DeleteObject(bar_br.into());

                    let text = if s.verse.is_empty() { "···" } else { s.verse.as_str() };
                    SetBkMode(dc, TRANSPARENT);
                    SetTextColor(dc, COLORREF(ac::rgb(0xf6f3ec)));
                    let font = CreateFontW(
                        -(13.5 * dpi) as i32,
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
                        CLEARTYPE_QUALITY,
                        0,
                        &h("Segoe UI"),
                    );
                    let of = SelectObject(dc, font.into());
                    let mut tr = if s.ar {
                        RECT { left: (10.0 * dpi) as i32, top: 0, right: w_px - h_px - (46.0 * dpi) as i32, bottom: h_px }
                    } else {
                        RECT { left: h_px + (46.0 * dpi) as i32, top: 0, right: w_px - (10.0 * dpi) as i32, bottom: h_px }
                    };
                    let mut wide: Vec<u16> = text.encode_utf16().collect();
                    DrawTextW(dc, &mut wide, &mut tr, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
                    SelectObject(dc, of);
                    let _ = DeleteObject(font.into());
                } else {
                    // Expanded controls: collapse, prev, play/pause disc, next, stop, open page, close
                    let step = w_px / 7;
                    let slot_cx = |i: i32| lx(i * step + step / 2);
                    let sym_pen = CreatePen(PS_SOLID, (1.8 * dpi).max(1.5) as i32, COLORREF(ac::rgb(0xe8e4dc)));
                    let op = SelectObject(dc, sym_pen.into());

                    // 0: collapse chevron
                    let c0 = slot_cx(0);
                    let d = (4.5 * dpi) as i32;
                    let _ = MoveToEx(dc, c0 - d, cy + d / 2, None);
                    let _ = LineTo(dc, c0, cy - d / 2);
                    let _ = LineTo(dc, c0 + d, cy + d / 2);

                    // 6: close X
                    let c6 = slot_cx(6);
                    let _ = MoveToEx(dc, c6 - d, cy - d, None);
                    let _ = LineTo(dc, c6 + d, cy + d);
                    let _ = MoveToEx(dc, c6 - d, cy + d, None);
                    let _ = LineTo(dc, c6 + d, cy - d);
                    SelectObject(dc, op);
                    let _ = DeleteObject(sym_pen.into());

                    // 1: prev, 3: next
                    let s_ic = (5.0 * dpi) as i32;
                    for (slot, dir) in [(1, -1), (3, 1)] {
                        let cx = slot_cx(slot);
                        let fdir = if s.ar { -dir } else { dir };
                        draw_tri(
                            dc,
                            [
                                POINT { x: cx - fdir * s_ic, y: cy - s_ic },
                                POINT { x: cx + fdir * (s_ic - 1), y: cy },
                                POINT { x: cx - fdir * s_ic, y: cy + s_ic },
                            ],
                            0xe8e4dc,
                        );
                        let bar = CreateSolidBrush(COLORREF(ac::rgb(0xe8e4dc)));
                        let bx = cx + fdir * s_ic;
                        let rc = RECT { left: bx - 1, top: cy - s_ic, right: bx + 1, bottom: cy + s_ic };
                        FillRect(dc, &rc, bar);
                        let _ = DeleteObject(bar.into());
                    }

                    // 2: circular play/pause disc
                    draw_play_disc(dc, slot_cx(2), cy, (14.5 * dpi) as i32, s.accent, s.playing);

                    // 4: stop square
                    let c4 = slot_cx(4);
                    let sb = CreateSolidBrush(COLORREF(ac::rgb(s.accent)));
                    let rc = RECT { left: c4 - s_ic, top: cy - s_ic, right: c4 + s_ic, bottom: cy + s_ic };
                    FillRect(dc, &rc, sb);
                    let _ = DeleteObject(sb.into());

                    // 5: subtle open-page pill with diagonal arrow (↗ / ↖)
                    let c5 = slot_cx(5);
                    let pr = (13.0 * dpi) as i32;
                    let pill_pen = CreatePen(PS_SOLID, (1.2 * dpi).max(1.0) as i32, COLORREF(ac::rgb(s.accent)));
                    let op_p = SelectObject(dc, pill_pen.into());
                    let ob_p = SelectObject(dc, GetStockObject(NULL_BRUSH));
                    let _ = RoundRect(dc, c5 - pr, cy - pr, c5 + pr, cy + pr, pr * 2, pr * 2);
                    SelectObject(dc, ob_p);
                    SelectObject(dc, op_p);
                    let _ = DeleteObject(pill_pen.into());

                    let arw_pen = CreatePen(PS_SOLID, (1.8 * dpi).max(1.5) as i32, COLORREF(ac::rgb(s.accent)));
                    let op_a = SelectObject(dc, arw_pen.into());
                    let ad = (4.2 * dpi) as i32;
                    let fdir = if s.ar { -1 } else { 1 };
                    let _ = MoveToEx(dc, c5 - fdir * ad, cy + ad, None);
                    let _ = LineTo(dc, c5 + fdir * ad, cy - ad);
                    let _ = MoveToEx(dc, c5, cy - ad, None);
                    let _ = LineTo(dc, c5 + fdir * ad, cy - ad);
                    let _ = LineTo(dc, c5 + fdir * ad, cy);
                    SelectObject(dc, op_a);
                    let _ = DeleteObject(arw_pen.into());
                }
                let _ = EndPaint(hwnd, &ps);
                return LRESULT(0);
            }
            _ => {}
        }
        DefWindowProcW(hwnd, msg, wp, lp)
    }
}
