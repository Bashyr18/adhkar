import XCTest
@testable import Adhkar

final class PrayerCalcTests: XCTestCase {
    private func minutesOfDay(_ ms: Int64, tz: String) -> Int {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = TimeZone(identifier: tz)!
        let c = cal.dateComponents([.hour, .minute], from: Date(timeIntervalSince1970: Double(ms) / 1000.0))
        return (c.hour ?? 0) * 60 + (c.minute ?? 0)
    }

    func testPublishedSunriseAndSunsetReferences() {
        let cases: [(String, Double, Double, String, Int, Int)] = [
            // London 2026-11-01: 06:56 / 16:33
            ("London", 51.5074, -0.1278, "Europe/London", 6 * 60 + 56, 16 * 60 + 33),
            // New York 2026-11-01: 06:26 / 16:53
            ("New York", 40.7128, -74.006, "America/New_York", 6 * 60 + 26, 16 * 60 + 53),
            // Makkah 2026-11-01: 06:24 / 17:46
            ("Makkah", 21.4225, 39.8262, "Asia/Riyadh", 6 * 60 + 24, 17 * 60 + 46)
        ]

        for (name, lat, lng, tz, expSunrise, expSunset) in cases {
            var opts = PrayerCalc.Opts()
            opts.lat = lat
            opts.lng = lng
            opts.method = "mwl"
            opts.tz = tz
            let day = PrayerCalc.day(y: 2026, m: 11, d: 1, opts: opts)
            let gotSunrise = minutesOfDay(day.sunrise, tz: tz)
            let gotSunset = minutesOfDay(day.maghrib, tz: tz)
            XCTAssertLessThanOrEqual(abs(gotSunrise - expSunrise), 3, "\(name) sunrise \(gotSunrise) vs \(expSunrise)")
            XCTAssertLessThanOrEqual(abs(gotSunset - expSunset), 3, "\(name) sunset \(gotSunset) vs \(expSunset)")
        }
    }

    func testChronologicalOrderingAcrossAllMethodsAndSeasons() {
        let methods = [
            "mwl", "isna", "egypt", "makkah", "karachi", "dubai", "qatar", "kuwait",
            "singapore", "jakim", "kemenag", "turkey", "france", "russia", "morocco",
            "algeria", "tunisia", "jordan"
        ]
        let dates = [(2026, 3, 20), (2026, 6, 21), (2026, 11, 1), (2026, 12, 21)]
        let places: [(Double, Double)] = [
            (51.5074, -0.1278),   // London
            (21.4225, 39.8262),   // Makkah
            (40.7128, -74.006),   // New York
            (-33.8688, 151.2093)  // Sydney (southern hemisphere)
        ]

        for (idx, method) in methods.enumerated() {
            let (lat, lng) = places[idx % places.count]
            for (y, m, d) in dates {
                var opts = PrayerCalc.Opts()
                opts.lat = lat
                opts.lng = lng
                opts.method = method
                opts.asr = idx % 2 == 0 ? "std" : "hanafi"
                opts.highLat = "angle"

                let day = PrayerCalc.day(y: y, m: m, d: d, opts: opts)
                let seq = [day.fajr, day.sunrise, day.dhuhr, day.asr, day.maghrib, day.isha, day.nextFajr]
                for i in 0..<seq.count {
                    XCTAssertNotEqual(seq[i], Int64.min, "Missing time for \(method) \(y)-\(m)-\(d)")
                    if i > 0 {
                        XCTAssertGreaterThan(seq[i], seq[i - 1], "Out of order for \(method) \(y)-\(m)-\(d)")
                    }
                }
                XCTAssertGreaterThan(day.lastThird, day.midnight)
                XCTAssertLessThan(day.lastThird, day.nextFajr)
            }
        }
    }

    func testPolarLatitudeFallbackProducesValidTimes() {
        for rule in ["angle", "mid", "seventh"] {
            var opts = PrayerCalc.Opts()
            opts.lat = 69.6492  // Tromsø (midnight sun in June)
            opts.lng = 18.9553
            opts.method = "mwl"
            opts.highLat = rule
            let day = PrayerCalc.day(y: 2026, m: 6, d: 21, opts: opts)
            let seq = [day.fajr, day.sunrise, day.dhuhr, day.asr, day.maghrib, day.isha, day.nextFajr]
            for v in seq {
                XCTAssertNotEqual(v, Int64.min, "Polar fallback must yield finite times for \(rule)")
            }
            for i in 1..<seq.count {
                // Under "mid", isha and nextFajr meet at exact solar midnight (<=)
                XCTAssertGreaterThanOrEqual(seq[i], seq[i - 1], "Polar ordering failed for \(rule)")
            }
        }
    }

    func testParityWithJavaScriptPrayerEngine() {
        // Golden epoch-ms vectors computed by web/js/prayer.js (must match within <= 1 minute)
        struct Vector {
            let name: String; let y: Int; let m: Int; let d: Int
            let lat: Double; let lng: Double; let tz: String
            let method: String; let asr: String
            let fajr: Int64; let sunrise: Int64; let dhuhr: Int64
            let asrMs: Int64; let maghrib: Int64; let isha: Int64
        }
        let vectors: [Vector] = [
            Vector(name: "London-Summer", y: 2026, m: 6, d: 21, lat: 51.5074, lng: -0.1278, tz: "Europe/London", method: "mwl", asr: "std",
                   fajr: 1782005460000, sunrise: 1782013380000, dhuhr: 1782043320000, asrMs: 1782059100000, maghrib: 1782073320000, isha: 1782080820000),
            Vector(name: "London-Winter", y: 2026, m: 12, d: 21, lat: 51.5074, lng: -0.1278, tz: "Europe/London", method: "mwl", asr: "std",
                   fajr: 1797832740000, sunrise: 1797840240000, dhuhr: 1797854340000, asrMs: 1797860280000, maghrib: 1797868380000, isha: 1797875400000),
            Vector(name: "Istanbul-Diyanet", y: 2026, m: 3, d: 20, lat: 41.0082, lng: 28.9784, tz: "Europe/Istanbul", method: "turkey", asr: "std",
                   fajr: 1773974160000, sunrise: 1773979260000, dhuhr: 1774001820000, asrMs: 1774014060000, maghrib: 1774023780000, isha: 1774028580000),
            Vector(name: "Karachi-Hanafi", y: 2026, m: 6, d: 21, lat: 24.8607, lng: 67.0011, tz: "Asia/Karachi", method: "karachi", asr: "hanafi",
                   fajr: 1781997240000, sunrise: 1782002580000, dhuhr: 1782027240000, asrMs: 1782044160000, maghrib: 1782051840000, isha: 1782057180000),
            Vector(name: "NewYork-ISNA", y: 2026, m: 11, d: 1, lat: 40.7128, lng: -74.006, tz: "America/New_York", method: "isna", asr: "std",
                   fajr: 1793527800000, sunrise: 1793532360000, dhuhr: 1793551200000, asrMs: 1793561340000, maghrib: 1793569920000, isha: 1793574540000),
            Vector(name: "Cairo-Egypt", y: 2026, m: 6, d: 21, lat: 30.0444, lng: 31.2357, tz: "Africa/Cairo", method: "egypt", asr: "std",
                   fajr: 1782004080000, sunrise: 1782010440000, dhuhr: 1782035820000, asrMs: 1782048720000, maghrib: 1782061140000, isha: 1782066780000),
            Vector(name: "Jakarta-Kemenag", y: 2026, m: 12, d: 21, lat: -6.2088, lng: 106.8456, tz: "Asia/Jakarta", method: "kemenag", asr: "std",
                   fajr: 1797801060000, sunrise: 1797806160000, dhuhr: 1797828660000, asrMs: 1797841080000, maghrib: 1797851100000, isha: 1797855660000),
            Vector(name: "Makkah-UmmAlQura", y: 2026, m: 11, d: 1, lat: 21.4225, lng: 39.8262, tz: "Asia/Riyadh", method: "makkah", asr: "std",
                   fajr: 1793498760000, sunrise: 1793503440000, dhuhr: 1793523840000, asrMs: 1793535600000, maghrib: 1793544300000, isha: 1793549700000)
        ]
        for v in vectors {
            var opts = PrayerCalc.Opts()
            opts.lat = v.lat; opts.lng = v.lng; opts.tz = v.tz
            opts.method = v.method; opts.asr = v.asr; opts.highLat = "angle"
            let day = PrayerCalc.day(y: v.y, m: v.m, d: v.d, opts: opts)
            for (label, got, want) in [
                ("fajr", day.fajr, v.fajr), ("sunrise", day.sunrise, v.sunrise),
                ("dhuhr", day.dhuhr, v.dhuhr), ("asr", day.asr, v.asrMs),
                ("maghrib", day.maghrib, v.maghrib), ("isha", day.isha, v.isha)
            ] {
                XCTAssertLessThanOrEqual(abs(got - want), 60_000, "\(v.name) \(label) drifted from JS engine")
            }
        }
    }
}
