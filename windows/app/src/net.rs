//! The only things Adhkār fetches from the internet, and only when you ask: recitations you choose to download, and a
//! new version when you check for one, and the weather over your area while you have it switched on. Windows' own TLS is used, and no redirect is followed blindly: each hop is
//! checked against the hosts allowed for that purpose.
use std::fs;
use std::io::Read;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::OnceLock;
use std::time::Duration;

use adhkar_common::{self as ac, js};

use crate::app;

pub fn agent_no_redirect() -> &'static ureq::Agent {
    static A: OnceLock<ureq::Agent> = OnceLock::new();
    A.get_or_init(|| {
        let mut b = ureq::AgentBuilder::new().timeout_connect(Duration::from_secs(15)).timeout_read(Duration::from_secs(30)).redirects(0).user_agent("Adhkar-Windows");
        if let Ok(t) = native_tls::TlsConnector::new() { b = b.tls_connector(std::sync::Arc::new(t)); }
        b.build()
    })
}

/* follows up to five redirects by hand, each one only to a host `ok` allows */
pub fn open(url: &str, ok: &dyn Fn(&str) -> bool) -> Result<ureq::Response, String> {
    let mut u = url.to_string();
    for _ in 0..5 {
        if u.contains('\\') || u.bytes().any(|b| b <= 0x20 || b == 0x7f) { return Err("invalid url".into()); }
        if !ok(&u) { return Err(format!("host not allowed: {}", host_of(&u))); }
        let r = match agent_no_redirect().get(&u).set("Accept", "application/vnd.github+json, application/octet-stream, */*").call() {
            Ok(r) => r,
            Err(ureq::Error::Status(_, r)) => r,
            Err(e) => return Err(e.to_string()),
        };
        let code = r.status();
        if (300..400).contains(&code) {
            let loc = r.header("Location").ok_or("redirect without a place")?.trim().to_string();
            if loc.is_empty() || loc.contains('\\') || loc.bytes().any(|b| b <= 0x20 || b == 0x7f) { return Err("invalid redirect".into()); }
            u = if loc.starts_with("https://") || loc.starts_with("http://") {
                loc
            } else if let Some(rest) = loc.strip_prefix("//") {
                format!("https://{}", rest)
            } else if loc.starts_with('/') {
                format!("https://{}{}", host_of(&u), loc)
            } else {
                let base = u.split(['?', '#']).next().unwrap_or(&u);
                let dir = base.rsplit_once('/').map(|x| x.0).unwrap_or(base);
                format!("{}/{}", dir, loc)
            };
            continue;
        }
        if code != 200 { return Err(format!("http {}", code)); }
        return Ok(r);
    }
    Err("too many redirects".into())
}
pub fn host_of(u: &str) -> String {
    let rest = u.split_once("://").map(|x| x.1).unwrap_or("");
    let auth = rest.split(['/', '\\', '?', '#']).next().unwrap_or("");
    if auth.contains('@') { return String::new(); }
    auth.split(':').next().unwrap_or("").to_lowercase()
}
pub fn text(r: ureq::Response, max: u64) -> Result<String, String> {
    let mut s = String::new();
    r.into_reader().take(max).read_to_string(&mut s).map_err(|e| e.to_string())?;
    Ok(s)
}
pub fn sha256(path: &Path) -> Option<String> {
    use sha2::{Digest, Sha256};
    let mut f = fs::File::open(path).ok()?;
    let mut h = Sha256::new();
    let mut buf = vec![0u8; 1 << 20];
    loop { let n = f.read(&mut buf).ok()?; if n == 0 { break; } h.update(&buf[..n]); }
    Some(h.finalize().iter().map(|b| format!("{:02x}", b)).collect())
}

/* the weather over the area now and the dust in its air, for the sky on Today: Open-Meteo's two hosts, the place cut to one decimal, nothing else. No answer
   is not an error: the sky then shows the hour alone. */
pub fn weather(lat: f64, lng: f64) {
    if !(lat.abs() <= 90.0 && lng.abs() <= 180.0) || WEATHER.swap(true, Ordering::SeqCst) { return; }
    std::thread::spawn(move || {
        let url = format!("https://api.open-meteo.com/v1/forecast?latitude={lat:.1}&longitude={lng:.1}&current=weather_code,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,temperature_2m,snow_depth&hourly=precipitation,snowfall,temperature_2m&past_hours=6&forecast_hours=1&timeformat=unixtime");
        let got = open(&url, &|u| u.starts_with("https://") && host_of(u) == "api.open-meteo.com").and_then(|r| text(r, 16384));
        if let Ok(s) = got {
            let air = format!("https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat:.1}&longitude={lng:.1}&current=dust&timeformat=unixtime");
            let air = open(&air, &|u| u.starts_with("https://") && host_of(u) == "air-quality-api.open-meteo.com").and_then(|r| text(r, 16384)).ok();
            let j = js(&with_air(&s, air.as_deref()));
            ac::post(move || if let Some(a) = app() { a.post(&format!("window.__native.onWeather&&__native.onWeather({})", j)) });
        }
        WEATHER.store(false, Ordering::SeqCst);
    });
}
static WEATHER: AtomicBool = AtomicBool::new(false);
/* one answer of the two: the dust goes in under "air", and is left out when it is not known */
fn with_air(sky: &str, air: Option<&str>) -> String {
    let (sky, air) = (sky.trim(), air.unwrap_or("").trim());
    if sky.starts_with('{') && air.starts_with('{') && air.ends_with('}') { format!("{{\"air\":{air},{}", &sky[1..]) } else { sky.to_string() }
}

fn pct_encode(s: &str) -> String {
    let mut out = String::with_capacity(s.len() * 2);
    for b in s.bytes() {
        if b.is_ascii_alphanumeric() || matches!(b, b'-' | b'_' | b'.' | b'~') {
            out.push(b as char);
        } else {
            out.push_str(&format!("%{:02X}", b));
        }
    }
    out
}

/* Place lookup when a user types a town, suburb or village that isn't in the offline city list:
   Open-Meteo's free geocoding endpoint only, no API key, no tracking, strictly host-checked. */
pub fn geocode(query: String, ar: bool, seq: u64) {
    let q = query.trim().to_string();
    if q.chars().count() < 2 {
        return;
    }
    std::thread::spawn(move || {
        let lang = if ar { "ar" } else { "en" };
        let url = format!(
            "https://geocoding-api.open-meteo.com/v1/search?name={}&count=8&language={}&format=json",
            pct_encode(&q),
            lang
        );
        let got = open(&url, &|u| u.starts_with("https://") && host_of(u) == "geocoding-api.open-meteo.com")
            .and_then(|r| text(r, 65536))
            .unwrap_or_else(|_| "{}".into());
        let j = js(&got);
        ac::post(move || {
            if let Some(a) = app() {
                a.post(&format!("window.__native.onGeocode&&__native.onGeocode({seq},{j})"));
            }
        });
    });
}

#[cfg(test)]
mod tests {
    use super::host_of;

    #[test]
    fn host_of_parses_and_rejects_userinfo() {
        assert_eq!(host_of("https://api.github.com/repos/a/b"), "api.github.com");
        assert_eq!(host_of("https://GITHUB.COM:443/path?x=1"), "github.com");
        assert_eq!(host_of("https://evil.com\\@github.com/x"), "evil.com");
        assert_eq!(host_of("https://github.com@evil.com/x"), "");
    }
}
