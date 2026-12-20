//! End-to-end encrypted, mutually authenticated local Wi-Fi sync server (zero cloud).
//! Binds strictly to the single chosen private IPv4 LAN interface on an ephemeral port for up to
//! 3 minutes. The WebView performs PBKDF2-SHA256 + AES-256-GCM encryption/decryption; this server
//! never sees the plaintext backup or raw pairing code:
//!   1. `GET /hello` returns `{v:2, sessionId, salt, proof}` so the phone authenticates the desktop
//!      BEFORE transmitting any backup ciphertext.
//!   2. `POST /exchange` verifies `X-Adhkar-Auth` in constant time BEFORE reading the body, locks
//!      out after 3 failed attempts, enforces an absolute deadline on active I/O, forwards the
//!      encrypted phone envelope to the WebView, and blocks until the WebView decrypts, validates,
//!      merges, persists, and replies with `syncAck(sessionId, ok, replyEnvelope)`.
use std::io::{Read, Write};
use std::net::{Ipv4Addr, SocketAddrV4, TcpListener, TcpStream, UdpSocket};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, Instant};

use serde_json::{json, Value};

use adhkar_common::{self as ac, js};

use crate::app;

const MAX_HEADER: usize = 8 * 1024;
const MAX_BODY: usize = 4 * 1024 * 1024;
const TTL: Duration = Duration::from_secs(180);
const MAX_ATTEMPTS: u8 = 3;

struct Session {
    stop: Arc<AtomicBool>,
}

struct PendingAck {
    session_id: String,
    tx: mpsc::SyncSender<(bool, String)>,
}

struct InitCfg {
    session_id: String,
    salt: String,
    auth_tag: String,
    proof: String,
}

static ACTIVE: Mutex<Option<Session>> = Mutex::new(None);
static PENDING_ACK: Mutex<Option<PendingAck>> = Mutex::new(None);

fn is_private_v4(ip: Ipv4Addr) -> bool {
    let o = ip.octets();
    o[0] == 10
        || (o[0] == 192 && o[1] == 168)
        || (o[0] == 172 && (16..=31).contains(&o[1]))
        || ip.is_loopback()
}

fn lan_ipv4() -> Ipv4Addr {
    if let Ok(s) = UdpSocket::bind("0.0.0.0:0") {
        if s.connect("192.0.2.1:80").is_ok() {
            if let Ok(std::net::SocketAddr::V4(v4)) = s.local_addr() {
                let ip = *v4.ip();
                if is_private_v4(ip) && !ip.is_loopback() {
                    return ip;
                }
            }
        }
    }
    Ipv4Addr::LOCALHOST
}

fn ct_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() || a.is_empty() {
        return false;
    }
    let mut diff: u8 = 0;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub fn stop() {
    if let Ok(mut g) = ACTIVE.lock() {
        if let Some(s) = g.take() {
            s.stop.store(true, Ordering::SeqCst);
        }
    }
    if let Ok(mut p) = PENDING_ACK.lock() {
        if let Some(pa) = p.take() {
            let _ = pa.tx.try_send((false, "cancelled".into()));
        }
    }
}

pub fn ack(session_id: &str, ok: bool, payload: String) {
    if let Ok(mut p) = PENDING_ACK.lock() {
        if let Some(pa) = p.as_ref() {
            if pa.session_id == session_id {
                let taken = p.take().unwrap();
                let _ = taken.tx.try_send((ok, payload));
            }
        }
    }
}

pub fn start(init_json: String) -> Option<String> {
    stop();
    let v: Value = serde_json::from_str(&init_json).ok()?;
    let cfg = InitCfg {
        session_id: v["sessionId"].as_str()?.to_string(),
        salt: v["salt"].as_str()?.to_string(),
        auth_tag: v["authTag"].as_str()?.to_string(),
        proof: v["proof"].as_str()?.to_string(),
    };
    if cfg.session_id.len() < 16 || cfg.salt.len() < 16 || cfg.auth_tag.len() != 64 || cfg.proof.len() < 16 {
        return None;
    }
    let ip = lan_ipv4();
    let listener = TcpListener::bind(SocketAddrV4::new(ip, 0)).ok()?;
    let port = listener.local_addr().ok()?.port();
    listener.set_nonblocking(true).ok()?;
    let url = format!("http://{}:{}", ip, port);
    let session_id = cfg.session_id.clone();
    let stop_flag = Arc::new(AtomicBool::new(false));
    if let Ok(mut g) = ACTIVE.lock() {
        *g = Some(Session {
            stop: Arc::clone(&stop_flag),
        });
    }
    std::thread::spawn(move || {
        serve_loop(listener, cfg, stop_flag, |sid, incoming, wait_for| {
            let (tx, rx) = mpsc::sync_channel::<(bool, String)>(1);
            if let Ok(mut p) = PENDING_ACK.lock() {
                *p = Some(PendingAck {
                    session_id: sid.to_string(),
                    tx,
                });
            }
            let script = format!(
                "window.__native&&__native.onLanSyncReq&&__native.onLanSyncReq({},{})",
                js(sid),
                js(&incoming)
            );
            ac::post(move || {
                if let Some(a) = app() {
                    a.post(&script);
                }
            });
            rx.recv_timeout(wait_for)
                .unwrap_or((false, "Desktop did not confirm save".into()))
        });
    });
    Some(
        json!({
            "url": url,
            "ip": ip.to_string(),
            "port": port,
            "ttl": TTL.as_secs(),
            "sessionId": session_id
        })
        .to_string(),
    )
}

fn serve_loop<F>(listener: TcpListener, cfg: InitCfg, stop_flag: Arc<AtomicBool>, on_exchange: F)
where
    F: Fn(&str, String, Duration) -> (bool, String),
{
    let deadline = Instant::now() + TTL;
    let mut attempts: u8 = 0;
    while !stop_flag.load(Ordering::SeqCst) && Instant::now() < deadline {
        match listener.accept() {
            Ok((mut stream, _)) => {
                if handle_client(
                    &mut stream,
                    &cfg,
                    &mut attempts,
                    deadline,
                    &stop_flag,
                    &on_exchange,
                ) {
                    break;
                }
                if attempts >= MAX_ATTEMPTS {
                    break;
                }
            }
            Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => {
                std::thread::sleep(Duration::from_millis(50));
            }
            Err(_) => break,
        }
    }
    stop_flag.store(true, Ordering::SeqCst);
}

fn write_resp(stream: &mut TcpStream, status: &str, body: &str) {
    let resp = format!(
        "HTTP/1.1 {}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n{}",
        status,
        body.len(),
        body
    );
    let _ = stream.write_all(resp.as_bytes());
    let _ = stream.flush();
}

fn remaining(deadline: Instant) -> Option<Duration> {
    let now = Instant::now();
    if now >= deadline {
        None
    } else {
        Some((deadline - now).min(Duration::from_secs(10)))
    }
}

fn handle_client<F>(
    stream: &mut TcpStream,
    cfg: &InitCfg,
    attempts: &mut u8,
    deadline: Instant,
    stop_flag: &AtomicBool,
    on_exchange: &F,
) -> bool
where
    F: Fn(&str, String, Duration) -> (bool, String),
{
    let _ = stream.set_nonblocking(false);
    let Some(rem) = remaining(deadline) else {
        return true;
    };
    let hdr_deadline = Instant::now() + rem.min(Duration::from_secs(5));
    let _ = stream.set_write_timeout(Some(rem.min(Duration::from_secs(10))));

    // Phase 1: Read headers ONLY (capped at MAX_HEADER and 5s budget against slowloris) before touching any body.
    let mut buf = Vec::with_capacity(2048);
    let mut tmp = [0u8; 2048];
    let mut header_end = None;
    while header_end.is_none() && buf.len() < MAX_HEADER {
        if stop_flag.load(Ordering::SeqCst) || remaining(deadline).is_none() {
            return true;
        }
        let Some(ht) = remaining(hdr_deadline) else {
            write_resp(stream, "408 Request Timeout", r#"{"error":"Header timeout"}"#);
            return false;
        };
        let _ = stream.set_read_timeout(Some(ht));
        match stream.read(&mut tmp) {
            Ok(0) => break,
            Ok(n) => {
                buf.extend_from_slice(&tmp[..n]);
                if let Some(pos) = buf.windows(4).position(|w| w == b"\r\n\r\n") {
                    header_end = Some(pos + 4);
                }
            }
            Err(_) => return false,
        }
    }

    let Some(end) = header_end else {
        write_resp(stream, "400 Bad Request", r#"{"error":"Invalid request"}"#);
        return false;
    };

    let hdr = String::from_utf8_lossy(&buf[..end - 4]);
    let mut lines = hdr.lines();
    let req_line = lines.next().unwrap_or("");
    let mut content_len: usize = 0;
    let mut got_auth = String::new();
    for line in lines {
        if let Some((k, v)) = line.split_once(':') {
            let kl = k.trim();
            if kl.eq_ignore_ascii_case("content-length") {
                content_len = v.trim().parse().unwrap_or(usize::MAX);
            } else if kl.eq_ignore_ascii_case("x-adhkar-auth") {
                got_auth = v.trim().to_string();
            }
        }
    }

    // Endpoint 1: GET /hello (mutual authentication step — returns encrypted proof, zero backup data)
    if req_line.starts_with("GET /hello ") {
        let hello = json!({
            "v": 3,
            "sessionId": cfg.session_id,
            "salt": cfg.salt,
            "proof": cfg.proof
        })
        .to_string();
        write_resp(stream, "200 OK", &hello);
        return false;
    }

    // Endpoint 2: POST /exchange
    if !req_line.starts_with("POST /exchange ") {
        write_resp(stream, "404 Not Found", r#"{"error":"Use Adhkar app to sync"}"#);
        return false;
    }

    // Constant-time authentication check BEFORE reading body!
    if !ct_eq(got_auth.as_bytes(), cfg.auth_tag.as_bytes()) {
        *attempts = attempts.saturating_add(1);
        if *attempts >= MAX_ATTEMPTS {
            write_resp(
                stream,
                "429 Too Many Requests",
                r#"{"error":"Too many wrong codes; session closed"}"#,
            );
            return true;
        }
        write_resp(stream, "403 Forbidden", r#"{"error":"Incorrect pairing code"}"#);
        return false;
    }

    if content_len == 0 || content_len > MAX_BODY {
        write_resp(stream, "413 Payload Too Large", r#"{"error":"Backup too large"}"#);
        return false;
    }

    // Phase 2: Read exact ciphertext body within bounded 15s budget (prevents slowloris stalling the session).
    let body_deadline = deadline.min(Instant::now() + Duration::from_secs(15));
    while buf.len() < end + content_len {
        if stop_flag.load(Ordering::SeqCst) {
            write_resp(stream, "503 Service Unavailable", r#"{"error":"Sync cancelled"}"#);
            return true;
        }
        let Some(t) = remaining(body_deadline) else {
            write_resp(stream, "408 Request Timeout", r#"{"error":"Sync timed out"}"#);
            return remaining(deadline).is_none();
        };
        let _ = stream.set_read_timeout(Some(t));
        let want = (end + content_len - buf.len()).min(tmp.len());
        match stream.read(&mut tmp[..want]) {
            Ok(0) => break,
            Ok(n) => buf.extend_from_slice(&tmp[..n]),
            Err(_) => return false,
        }
    }
    if buf.len() < end + content_len {
        write_resp(stream, "400 Bad Request", r#"{"error":"Incomplete body"}"#);
        return false;
    }

    let body_slice = &buf[end..end + content_len];
    let Ok(body_str) = std::str::from_utf8(body_slice) else {
        write_resp(stream, "400 Bad Request", r#"{"error":"Invalid UTF-8"}"#);
        return false;
    };
    let Ok(env) = serde_json::from_str::<Value>(body_str) else {
        write_resp(stream, "400 Bad Request", r#"{"error":"Invalid JSON"}"#);
        return false;
    };
    if env["v"].as_i64() != Some(2) || env["iv"].as_str().is_none() || env["ct"].as_str().is_none() {
        write_resp(stream, "400 Bad Request", r#"{"error":"Expected encrypted v2 envelope"}"#);
        return false;
    }

    // Wait for Desktop WebView to decrypt, validate, merge, persist, and seal reply within remaining deadline.
    let Some(wait_for) = remaining(deadline) else {
        write_resp(stream, "408 Request Timeout", r#"{"error":"Sync expired"}"#);
        return true;
    };
    let (ok, reply) = on_exchange(&cfg.session_id, body_str.to_string(), wait_for);
    if stop_flag.load(Ordering::SeqCst) || remaining(deadline).is_none() {
        write_resp(stream, "503 Service Unavailable", r#"{"error":"Sync cancelled or expired"}"#);
        return true;
    }
    if !ok || reply.len() > MAX_BODY {
        let msg = json!({ "error": if reply.is_empty() { "Desktop rejected backup" } else { &reply } }).to_string();
        write_resp(stream, "400 Bad Request", &msg);
        return false;
    }
    write_resp(stream, "200 OK", &reply);
    true
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_cfg() -> InitCfg {
        InitCfg {
            session_id: "0123456789abcdef0123456789abcdef".into(),
            salt: "aabbccddeeff00112233445566778899".into(),
            auth_tag: "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef".into(),
            proof: r#"{"v":2,"iv":"AAAA","ct":"BBBB"}"#.into(),
        }
    }

    #[test]
    fn hello_then_authenticated_exchange_waits_for_ack() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        listener.set_nonblocking(true).unwrap();
        let stop = Arc::new(AtomicBool::new(false));
        let stop_bg = Arc::clone(&stop);
        let cfg = test_cfg();
        let tag = cfg.auth_tag.clone();
        let t = std::thread::spawn(move || {
            serve_loop(listener, cfg, stop_bg, |_sid, incoming, _wait| {
                assert!(incoming.contains(r#""ct":"PHONE_CT""#));
                (true, r#"{"v":2,"iv":"DDDD","ct":"DESK_CT"}"#.into())
            });
        });

        // 1. GET /hello exposes proof, zero backup data
        let mut s0 = TcpStream::connect(("127.0.0.1", port)).unwrap();
        write!(s0, "GET /hello HTTP/1.1\r\nHost: 127.0.0.1\r\n\r\n").unwrap();
        let mut r0 = String::new();
        s0.read_to_string(&mut r0).unwrap();
        assert!(r0.starts_with("HTTP/1.1 200"));
        assert!(r0.contains(r#""proof""#));

        // 2. Wrong auth tag rejected with 403
        let mut s1 = TcpStream::connect(("127.0.0.1", port)).unwrap();
        let body = r#"{"v":2,"iv":"PPPP","ct":"PHONE_CT"}"#;
        write!(
            s1,
            "POST /exchange HTTP/1.1\r\nHost: 127.0.0.1\r\nX-Adhkar-Auth: bad\r\nContent-Length: {}\r\n\r\n{}",
            body.len(),
            body
        )
        .unwrap();
        let mut r1 = String::new();
        s1.read_to_string(&mut r1).unwrap();
        assert!(r1.starts_with("HTTP/1.1 403"));

        // 3. Valid auth tag exchanges encrypted envelope after ack
        let mut s2 = TcpStream::connect(("127.0.0.1", port)).unwrap();
        write!(
            s2,
            "POST /exchange HTTP/1.1\r\nHost: 127.0.0.1\r\nX-Adhkar-Auth: {}\r\nContent-Length: {}\r\n\r\n{}",
            tag,
            body.len(),
            body
        )
        .unwrap();
        let mut r2 = String::new();
        s2.read_to_string(&mut r2).unwrap();
        assert!(r2.starts_with("HTTP/1.1 200"));
        assert!(r2.contains(r#""ct":"DESK_CT""#));
        t.join().unwrap();
    }

    #[test]
    fn locks_out_after_three_wrong_codes() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        listener.set_nonblocking(true).unwrap();
        let stop = Arc::new(AtomicBool::new(false));
        let stop_bg = Arc::clone(&stop);
        let t = std::thread::spawn(move || {
            serve_loop(listener, test_cfg(), stop_bg, |_, _, _| (true, String::new()));
        });
        for i in 0..3 {
            let mut s = TcpStream::connect(("127.0.0.1", port)).unwrap();
            write!(
                s,
                "POST /exchange HTTP/1.1\r\nHost: 127.0.0.1\r\nX-Adhkar-Auth: wrong\r\nContent-Length: 2\r\n\r\n{{}}"
            )
            .unwrap();
            let mut r = String::new();
            s.read_to_string(&mut r).unwrap();
            if i < 2 {
                assert!(r.starts_with("HTTP/1.1 403"));
            } else {
                assert!(r.starts_with("HTTP/1.1 429"));
            }
        }
        t.join().unwrap();
    }
}
