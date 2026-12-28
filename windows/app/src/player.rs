//! Non-activating media remote. The WebView owns playback and decides which
//! controls are live. This window only mirrors state and forwards commands.
use adhkar_common::{self as ac, h};
use std::cell::Cell;
use windows::core::PCWSTR;
use windows::Win32::{
    Foundation::*, Graphics::Gdi::*, System::LibraryLoader::GetModuleHandleW,
    UI::WindowsAndMessaging::*,
};

#[derive(Clone, Copy, Default)]
struct Remote {
    hwnd: HWND,
    on: bool,
    playing: bool,
    ar: bool,
    open: bool,
    hidden: bool,
    accent: u32,
}
thread_local! { static STATE:Cell<Remote>=Cell::new(Remote::default()); }

pub fn update(on: bool, playing: bool, color: String, ar: bool) {
    let mut s = STATE.get();
    s.on = on;
    s.playing = playing;
    s.ar = ar;
    s.accent = u32::from_str_radix(color.trim_start_matches('#'), 16).unwrap_or(0xf1d59e);
    if !on {
        s.open = false;
        s.hidden = false;
    }
    STATE.set(s);
    refresh();
}

pub fn refresh() {
    unsafe {
        let Some(a) = crate::app() else { return };
        let mut s = STATE.get();
        let front = GetForegroundWindow() == a.hwnd
            && IsWindowVisible(a.hwnd).as_bool()
            && !IsIconic(a.hwnd).as_bool();
        if front {
            s.hidden = false;
            STATE.set(s);
        }
        if !s.on || front || s.hidden {
            if !s.hwnd.is_invalid() {
                let _ = ShowWindow(s.hwnd, SW_HIDE);
            }
            return;
        }
        if s.hwnd.is_invalid() {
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
            let Ok(hwnd) = CreateWindowExW(
                WS_EX_TOPMOST | WS_EX_NOACTIVATE | WS_EX_TOOLWINDOW,
                &class,
                &h("Adhkar • Recitation"),
                WS_POPUP,
                mi.rcWork.right - 210,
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
            s.hwnd = hwnd;
            STATE.set(s);
        }
        let unit = (42.0 * ac::dpi_of(s.hwnd)) as i32;
        let w = unit * if s.open { 7 } else { 3 };
        let mut r = RECT::default();
        let _ = GetWindowRect(s.hwnd, &mut r);
        let mut mi = MONITORINFO {
            cbSize: std::mem::size_of::<MONITORINFO>() as u32,
            ..Default::default()
        };
        if !GetMonitorInfoW(MonitorFromWindow(s.hwnd, MONITOR_DEFAULTTONEAREST), &mut mi).as_bool()
        {
            return;
        }
        let m = mi.rcWork;
        let x = r.left.min(m.right - w).max(m.left);
        let y = r.top.min(m.bottom - unit).max(m.top);
        let _ = SetWindowPos(
            s.hwnd,
            Some(HWND_TOPMOST),
            x,
            y,
            w,
            unit,
            SWP_NOACTIVATE | SWP_SHOWWINDOW,
        );
        let region = CreateRoundRectRgn(0, 0, w + 1, unit + 1, unit, unit);
        if SetWindowRgn(s.hwnd, Some(region), true) == 0 {
            let _ = DeleteObject(region.into());
        }
        let _ = InvalidateRect(Some(s.hwnd), None, false);
    }
}
extern "system" fn proc(hwnd: HWND, msg: u32, wp: WPARAM, lp: LPARAM) -> LRESULT {
    unsafe {
        let mut s = STATE.get();
        let mut r = RECT::default();
        let _ = GetClientRect(hwnd, &mut r);
        let u = r.bottom.max(1);
        let labels = if s.open {
            [
                "⠿",
                "−",
                "|◀",
                if s.playing { "Ⅱ" } else { "▶" },
                "▶|",
                "■",
                "×",
            ]
            .as_slice()
            .to_vec()
        } else {
            vec!["⠿", "⋯", if s.playing { "Ⅱ" } else { "▶" }]
        };
        let index = |x: i32| if s.ar { (r.right - 1 - x) / u } else { x / u };
        match msg {
            WM_NCHITTEST => {
                let mut p = POINT {
                    x: lp.0 as i16 as i32,
                    y: (lp.0 >> 16) as i16 as i32,
                };
                let _ = ScreenToClient(hwnd, &mut p);
                return LRESULT(if index(p.x) == 0 { HTCAPTION } else { HTCLIENT } as isize);
            }
            WM_MOUSEACTIVATE => return LRESULT(MA_NOACTIVATE as isize),
            WM_EXITSIZEMOVE | WM_DPICHANGED | WM_DISPLAYCHANGE => {
                ac::later(refresh);
                return LRESULT(0);
            }
            WM_CLOSE => {
                s.hidden = true;
                STATE.set(s);
                refresh();
                return LRESULT(0);
            }
            WM_LBUTTONUP if s.on => {
                let i = index(lp.0 as i16 as i32);
                let cmd = match i {
                    1 => {
                        s.open = !s.open;
                        STATE.set(s);
                        refresh();
                        return LRESULT(0);
                    }
                    2 if s.open => "prev",
                    2 | 3 => "toggle",
                    4 => "next",
                    5 => "stop",
                    6 => {
                        s.hidden = true;
                        STATE.set(s);
                        refresh();
                        return LRESULT(0);
                    }
                    _ => return LRESULT(0),
                };
                if let Some(a) = crate::app() {
                    a.post(&format!(
                        "window.A&&A.quran&&A.quran.sounding()&&A.kahfMedia('{cmd}')"
                    ));
                }
                return LRESULT(0);
            }
            WM_PAINT => {
                let mut ps = PAINTSTRUCT::default();
                let dc = BeginPaint(hwnd, &mut ps);
                let b = CreateSolidBrush(COLORREF(ac::rgb(0x151925)));
                FillRect(dc, &r, b);
                let _ = DeleteObject(b.into());
                SetBkMode(dc, TRANSPARENT);
                SetTextColor(dc, COLORREF(ac::rgb(s.accent)));
                let f = CreateFontW(
                    -u / 2,
                    0,
                    0,
                    0,
                    500,
                    0,
                    0,
                    0,
                    DEFAULT_CHARSET,
                    OUT_DEFAULT_PRECIS,
                    CLIP_DEFAULT_PRECIS,
                    CLEARTYPE_QUALITY,
                    0,
                    &h("Segoe UI Symbol"),
                );
                let old = SelectObject(dc, f.into());
                for (i, label) in labels.iter().enumerate() {
                    let left = if s.ar {
                        r.right - (i as i32 + 1) * u
                    } else {
                        i as i32 * u
                    };
                    let mut cell = RECT {
                        left,
                        right: left + u,
                        top: 0,
                        bottom: u,
                    };
                    DrawTextW(
                        dc,
                        &mut label.encode_utf16().collect::<Vec<_>>(),
                        &mut cell,
                        DT_CENTER | DT_VCENTER | DT_SINGLELINE,
                    );
                }
                SelectObject(dc, old);
                let _ = DeleteObject(f.into());
                let _ = EndPaint(hwnd, &ps);
                return LRESULT(0);
            }
            _ => {}
        }
        DefWindowProcW(hwnd, msg, wp, lp)
    }
}
