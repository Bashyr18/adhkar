//! Windows Hello biometric / PIN unlock for the Private Notebook.
//! The notebook's derived key is sealed per-user with Windows DPAPI (CryptProtectData)
//! and only released after Windows Hello (UserConsentVerifier) returns Verified.
use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};

use serde_json::{json, Value};
use windows::core::HSTRING;
use windows::Security::Credentials::UI::{
    UserConsentVerificationResult, UserConsentVerifier, UserConsentVerifierAvailability,
};
use windows::Win32::Foundation::LocalFree;
use windows::Win32::Security::Cryptography::{
    CryptProtectData, CryptUnprotectData, CRYPTPROTECT_UI_FORBIDDEN, CRYPT_INTEGER_BLOB,
};

use adhkar_common::{self as ac, js};

use crate::{app, store};

static GEN: AtomicU64 = AtomicU64::new(0);

fn bio_path() -> PathBuf {
    store::root().join("notebook.bio")
}

fn reply(id: &str, value: &str) {
    if id.is_empty() {
        return;
    }
    let script = format!(
        "window.__native&&__native.onNotebookBio&&__native.onNotebookBio({},{})",
        js(id),
        js(value)
    );
    ac::post(move || {
        if let Some(a) = app() {
            a.post(&script);
        }
    });
}

fn protect(plain: &[u8]) -> Option<Vec<u8>> {
    unsafe {
        let inp = CRYPT_INTEGER_BLOB {
            cbData: plain.len() as u32,
            pbData: plain.as_ptr() as *mut u8,
        };
        let mut out = CRYPT_INTEGER_BLOB::default();
        if CryptProtectData(
            &inp,
            None,
            None,
            None,
            None,
            CRYPTPROTECT_UI_FORBIDDEN,
            &mut out,
        )
        .is_err()
        {
            return None;
        }
        let slice = std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec();
        let _ = LocalFree(Some(windows::Win32::Foundation::HLOCAL(out.pbData as _)));
        Some(slice)
    }
}

fn unprotect(cipher: &[u8]) -> Option<Vec<u8>> {
    unsafe {
        let inp = CRYPT_INTEGER_BLOB {
            cbData: cipher.len() as u32,
            pbData: cipher.as_ptr() as *mut u8,
        };
        let mut out = CRYPT_INTEGER_BLOB::default();
        if CryptUnprotectData(
            &inp,
            None,
            None,
            None,
            None,
            CRYPTPROTECT_UI_FORBIDDEN,
            &mut out,
        )
        .is_err()
        {
            return None;
        }
        let slice = std::slice::from_raw_parts(out.pbData, out.cbData as usize).to_vec();
        let _ = LocalFree(Some(windows::Win32::Foundation::HLOCAL(out.pbData as _)));
        Some(slice)
    }
}

fn clear_file() {
    let _ = fs::remove_file(bio_path());
}

pub fn bio_type() -> &'static str {
    let avail = UserConsentVerifier::CheckAvailabilityAsync()
        .and_then(|op| op.get())
        .ok();
    if avail == Some(UserConsentVerifierAvailability::Available) {
        "hello"
    } else {
        ""
    }
}

pub fn handle(action: String, id: String, slot: String, secret: String, ar: bool) {
    match action.as_str() {
        "clear" => {
            GEN.fetch_add(1, Ordering::SeqCst);
            clear_file();
            reply(&id, "ok");
        }
        "cancel" => {
            GEN.fetch_add(1, Ordering::SeqCst);
        }
        "enable" => {
            let mine = GEN.fetch_add(1, Ordering::SeqCst) + 1;
            std::thread::spawn(move || {
                let msg = if ar {
                    "تأكيد هويتك لفتح الدفتر الخاص عبر Windows Hello"
                } else {
                    "Confirm your identity to unlock your Private Notebook with Windows Hello"
                };
                let verified = UserConsentVerifier::RequestVerificationAsync(&HSTRING::from(msg))
                    .and_then(|op| op.get())
                    .ok()
                    == Some(UserConsentVerificationResult::Verified);
                if GEN.load(Ordering::SeqCst) != mine {
                    return;
                }
                if !verified || slot.is_empty() || secret.is_empty() {
                    reply(&id, "");
                    return;
                }
                let payload = json!({ "slot": slot, "secret": secret }).to_string();
                let ok = protect(payload.as_bytes())
                    .map(|blob| fs::write(bio_path(), blob).is_ok())
                    .unwrap_or(false);
                reply(&id, if ok { "ok" } else { "" });
            });
        }
        "unlock" => {
            let mine = GEN.fetch_add(1, Ordering::SeqCst) + 1;
            std::thread::spawn(move || {
                let Some(raw) = fs::read(bio_path()).ok().and_then(|b| unprotect(&b)) else {
                    reply(&id, "");
                    return;
                };
                let parsed: Value = serde_json::from_slice(&raw).unwrap_or(Value::Null);
                let stored_slot = parsed["slot"].as_str().unwrap_or("");
                let stored_secret = parsed["secret"].as_str().unwrap_or("").to_string();
                if stored_slot.is_empty() || stored_slot != slot || stored_secret.is_empty() {
                    clear_file();
                    reply(&id, "");
                    return;
                }
                let msg = if ar {
                    "افتح الدفتر الخاص في أذكار"
                } else {
                    "Unlock your Adhkār Private Notebook"
                };
                let verified = UserConsentVerifier::RequestVerificationAsync(&HSTRING::from(msg))
                    .and_then(|op| op.get())
                    .ok()
                    == Some(UserConsentVerificationResult::Verified);
                if GEN.load(Ordering::SeqCst) != mine {
                    return;
                }
                reply(&id, if verified { &stored_secret } else { "" });
            });
        }
        _ => reply(&id, ""),
    }
}

#[cfg(test)]
mod tests {
    use super::{protect, unprotect};

    #[test]
    fn dpapi_round_trip() {
        let sample = b"adhkar-notebook-dpapi-test-key";
        let sealed = protect(sample).expect("DPAPI CryptProtectData failed");
        assert_ne!(sealed.as_slice(), sample);
        let opened = unprotect(&sealed).expect("DPAPI CryptUnprotectData failed");
        assert_eq!(opened.as_slice(), sample);
    }
}
