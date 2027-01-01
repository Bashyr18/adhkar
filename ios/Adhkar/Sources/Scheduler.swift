import Foundation
import UserNotifications

/// Schedules upcoming prayer, adhkār, Sunnah, Ramaḍān and Jumuʿah notifications via UNUserNotificationCenter,
/// keeping within Apple's 64-pending-notification limit by scheduling the soonest 60 events across the coming days.
final class Scheduler {
    static let shared = Scheduler()

    static let chPrayer = "prayer_tap"
    static let chAdhan = "prayer_adhan"
    static let chAdhkar = "adhkar"
    static let chSunnah = "sunnah"

    static let catPrayer = "ADHKAR_PRAYER"
    static let catIftarPrayer = "ADHKAR_IFTAR_PRAYER"
    static let catAdhkar = "ADHKAR_SNOOZE"
    static let catAction = "ADHKAR_ACTION"

    static let actPrayed = "ACTION_PRAYED"
    static let actAfterPrayer = "ACTION_AFTER_PRAYER"
    static let actSnooze15 = "ACTION_SNOOZE_15"
    static let actOpen = "ACTION_OPEN"

    static let maxScheduled = 60
    private static let minMs: Int64 = 60_000
    private static let iftarDuaRoute = "#/r/ramadan/1"

    struct Ev: Equatable {
        let id: String
        let at: Int64
        let ch: String
        let title: String
        let text: String
        let route: String
        let action: String?
        let actionRoute: String?
        let snooze: Bool
        var expires: Int64 = 0

        var endMs: Int64 {
            expires > at ? expires : at + 60 * 60_000
        }
    }

    private let center = UNUserNotificationCenter.current()
    private let statusLock = NSLock()
    private let scheduleQueue = DispatchQueue(label: "com.adhkar.app.scheduler", qos: .utility)
    private var cachedStatus: UNAuthorizationStatus = .notDetermined

    var isAuthorized: Bool {
        let st = statusLock.withLock { cachedStatus }
        return st == .authorized || st == .provisional || st == .ephemeral
    }

    var isDenied: Bool {
        statusLock.withLock { cachedStatus } == .denied
    }

    func refreshAuthorizationStatus(completion: ((UNAuthorizationStatus) -> Void)? = nil) {
        center.getNotificationSettings { [weak self] settings in
            guard let self = self else { return }
            self.statusLock.withLock { self.cachedStatus = settings.authorizationStatus }
            completion?(settings.authorizationStatus)
        }
    }

    func registerCategories() {
        let prayed = UNNotificationAction(
            identifier: Self.actPrayed,
            title: L.t("Prayed", "صلّيت"),
            options: []
        )
        let afterPrayer = UNNotificationAction(
            identifier: Self.actAfterPrayer,
            title: L.t("After-prayer adhkār", "أذكار بعد الصلاة"),
            options: [.foreground]
        )
        let prayerCategory = UNNotificationCategory(
            identifier: Self.catPrayer,
            actions: [prayed, afterPrayer],
            intentIdentifiers: [],
            options: []
        )

        let begin = UNNotificationAction(
            identifier: Self.actOpen,
            title: L.t("Begin", "ابدأ"),
            options: [.foreground]
        )
        let iftar = UNNotificationAction(
            identifier: Self.actOpen,
            title: L.t("Ifṭār duʿāʾ", "دعاء الإفطار"),
            options: [.foreground]
        )
        let iftarPrayerCategory = UNNotificationCategory(
            identifier: Self.catIftarPrayer,
            actions: [prayed, iftar],
            intentIdentifiers: [],
            options: []
        )
        let snooze = UNNotificationAction(
            identifier: Self.actSnooze15,
            title: L.t("In 15 min", "بعد ١٥ دقيقة"),
            options: []
        )
        let adhkarCategory = UNNotificationCategory(
            identifier: Self.catAdhkar,
            actions: [begin, snooze],
            intentIdentifiers: [],
            options: []
        )

        let openAction = UNNotificationAction(
            identifier: Self.actOpen,
            title: L.t("Open", "فتح"),
            options: [.foreground]
        )
        let actionCategory = UNNotificationCategory(
            identifier: Self.catAction,
            actions: [openAction],
            intentIdentifiers: [],
            options: []
        )

        center.setNotificationCategories([prayerCategory, iftarPrayerCategory, adhkarCategory, actionCategory])
    }

    func requestAuthorization(onResult: @escaping (Bool) -> Void) -> Bool {
        if isAuthorized {
            return true
        }
        center.requestAuthorization(options: [.alert, .sound, .badge]) { [weak self] granted, _ in
            self?.refreshAuthorizationStatus { _ in
                DispatchQueue.main.async {
                    if granted {
                        self?.scheduleAll()
                    }
                    onResult(granted)
                }
            }
        }
        return false
    }

    func notificationStateJSON(store: Store = .shared) -> String {
        let obj: [String: Any] = [
            "granted": isAuthorized,
            "exact": true,
            "nextAt": isAuthorized ? store.nextReminderAt : 0
        ]
        guard let data = try? JSONSerialization.data(withJSONObject: obj),
              let str = String(data: data, encoding: .utf8) else {
            return "{\"granted\":false,\"exact\":true,\"nextAt\":0}"
        }
        return str
    }

    /// Computes all reminder events for the civil day containing `nowMs` shifted by `off` days.
    static func events(cfg: [String: Any], opts o: PrayerCalc.Opts, nowMs: Int64, off: Int) -> [Ev] {
        var out: [Ev] = []
        guard let n = cfg["notif"] as? [String: Any], Store.boolVal(n["enabled"], default: false) else {
            return out
        }

        let d = PrayerCalc.dayAt(ms: nowMs, offset: off, opts: o)
        let key = PrayerCalc.key(d)
        let place = Store.locName(from: cfg)
        let excused = Store.boolVal(cfg["excused"], default: false)

        // The web core supplies these already localised and timed for the selected city.
        let reading = (cfg["quran"] as? [String: Any])?["rings"] as? [[String: Any]] ?? []
        let cards = cfg["cards"] as? [[String: Any]] ?? []
        for (items, channel) in [(reading, chAdhkar), (cards, chSunnah)] {
            for item in items {
                guard let id = item["id"] as? String, id.hasSuffix("-" + key),
                      let at = (item["at"] as? NSNumber)?.int64Value,
                      let title = item["t"] as? String, let text = item["b"] as? String,
                      let route = item["r"] as? String, route.hasPrefix("#/") else { continue }
                out.append(Ev(id: id, at: at, ch: channel, title: title, text: text, route: route,
                              action: nil, actionRoute: nil, snooze: false,
                              expires: channel == chAdhkar ? d.nextFajr : max(d.isha, at + 180 * minMs)))
            }
        }

        // Planned fasts (reminder at Maghrib the evening before)
        if let plan = cfg["fastPlan"] as? [String], !excused {
            let tm = PrayerCalc.dayAt(ms: nowMs, offset: off + 1, opts: o)
            let tk = PrayerCalc.key(tm)
            if plan.contains(tk) && !Store.noFastDay(cfg: cfg, y: tm.y, m: tm.m, d: tm.d) {
                let fajrTxt = Store.fmtTime(cfg: cfg, opts: o, ms: tm.fajr)
                out.append(Ev(
                    id: "fp-\(key)",
                    at: d.maghrib,
                    ch: chSunnah,
                    title: L.t("Tomorrow you plan to fast", "غدًا تنوي الصيام"),
                    text: L.t(
                        "Make your intention tonight, and eat suḥūr before Fajr at \(fajrTxt).",
                        "انوِ الليلة، وتسحّر قبل الفجر \(fajrTxt)."
                    ),
                    route: "#/calendar",
                    action: nil,
                    actionRoute: nil,
                    snooze: false
                ))
            }
        }

        // The white days, two days ahead
        if let white = cfg["whiteSoon"] as? [String], !excused, white.contains(key) {
            out.append(Ev(
                id: "wd-\(key)",
                at: d.maghrib,
                ch: chSunnah,
                title: L.t("The white days begin in two days", "الأيام البيض بعد يومين"),
                text: L.t(
                    "The 13th, 14th and 15th of the month. Tap to plan the fasts.",
                    "الثالث عشر والرابع عشر والخامس عشر من الشهر. اضغط لتخطّط لصيامها."
                ),
                route: "#/calendar",
                action: nil,
                actionRoute: nil,
                snooze: false
            ))
        }

        let today = cfg["today"] as? [String: Any]
        let smart = Store.boolVal(n["smart"], default: true) && today != nil && key == (today?["key"] as? String)
        let pr = excused ? nil : (n["prayers"] as? [String: Any])
        let pre = Store.intVal(n["pre"], default: 0)
        let atTime = Store.boolVal(n["adhan"], default: true) ? chAdhan : chPrayer

        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = PrayerCalc.zone(o)
        let dhuhrDate = Date(timeIntervalSince1970: Double(d.dhuhr) / 1000.0)
        let isFriday = cal.component(.weekday, from: dhuhrDate) == 6 // Sunday = 1, Friday = 6
        let sis = (cfg["gender"] as? String) == "f"

        let rm = n["ramadan"] as? [String: Any]
        let isRamadanDay = Store.hijriMonth(cfg: cfg, y: d.y, m: d.m, d: d.d) == 9
        let ramIftar = !excused && isRamadanDay && Store.boolVal(rm?["iftar"], default: true)
        var maghribMerged = false

        for k in PrayerCalc.prayers {
            let at = d.get(k)
            let nm: String
            if isFriday && k == "dhuhr" {
                nm = sis ? L.t("Jumuʿah or Dhuhr", "الجمعة أو الظهر") : L.t("Jumuʿah", "الجمعة")
            } else {
                nm = L.prayer(k)
            }
            if let pr = pr, Store.boolVal(pr[k], default: false) {
                let timeTxt = Store.fmtTime(cfg: cfg, opts: o, ms: at)
                let placeEn = place.isEmpty ? "" : " in \(place)"
                let placeAr = place.isEmpty ? "" : " في \(place)"
                if k == "maghrib" && ramIftar {
                    maghribMerged = true
                    out.append(Ev(
                        id: "p-maghrib-\(key)",
                        at: at,
                        ch: atTime,
                        title: L.t("Maghrib & Ifṭār · ", "المغرب والإفطار · ") + timeTxt,
                        text: L.t(
                            "Dhahabaẓ-ẓama’u wabtallatil-ʿurūq, wa thabatal-ajru in shā’ Allāh.",
                            "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ العُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ"
                        ),
                        route: "#/ramadan",
                        action: L.t("Ifṭār duʿāʾ", "دعاء الإفطار"),
                        actionRoute: iftarDuaRoute,
                        snooze: false
                    ))
                } else {
                    out.append(Ev(
                        id: "p-\(k)-\(key)",
                        at: at,
                        ch: atTime,
                        title: "\(nm) · \(timeTxt)",
                        text: L.t(
                            "It is time for \(nm)\(placeEn). Then the adhkār after the prayer.",
                            "حان وقت \(nm)\(placeAr)، ثم أذكار بعد الصلاة."
                        ),
                        route: "#/salah",
                        action: L.t("After-prayer adhkār", "أذكار بعد الصلاة"),
                        actionRoute: "#/r/salah/0/\(k)",
                        snooze: false
                    ))
                }
                if pre > 0 {
                    out.append(Ev(
                        id: "q-\(k)-\(key)",
                        at: at - Int64(pre) * minMs,
                        ch: chPrayer,
                        title: L.t("\(nm) in \(pre) minutes", "\(nm) بعد \(L.n(pre)) دقيقة"),
                        text: "\(timeTxt)\(L.t(" · a moment to make wuḍūʾ", " · وقت للوضوء"))",
                        route: "#/salah",
                        action: nil,
                        actionRoute: nil,
                        snooze: false
                    ))
                }
            }
        }

        // Morning adhkār
        if let m = n["morning"] as? [String: Any],
           Store.boolVal(m["on"], default: false),
           !(smart && Store.boolVal(today?["morning"], default: false)) {
            let after = Int64(Store.intVal(m["after"], default: 20)) * minMs
            if (m["from"] as? String) == "sunrise" {
                out.append(Ev(
                    id: "m-\(key)",
                    at: d.sunrise + after,
                    ch: chAdhkar,
                    title: L.t("Morning adhkār", "أذكار الصباح"),
                    text: L.t("Begin the day with remembrance.", "ابدأ يومك بذكر الله."),
                    route: "#/c/morning",
                    action: L.t("Begin", "ابدأ"),
                    actionRoute: "#/r/morning/0",
                    snooze: true,
                    expires: d.dhuhr
                ))
            } else {
                let srTxt = Store.fmtTime(cfg: cfg, opts: o, ms: d.sunrise)
                out.append(Ev(
                    id: "m-\(key)",
                    at: d.fajr + after,
                    ch: chAdhkar,
                    title: L.t("Morning adhkār", "أذكار الصباح"),
                    text: L.t(
                        "Begin the day with remembrance. Before sunrise at \(srTxt) is best.",
                        "ابدأ يومك بذكر الله، والأفضل قبل الشروق \(srTxt)."
                    ),
                    route: "#/c/morning",
                    action: L.t("Begin", "ابدأ"),
                    actionRoute: "#/r/morning/0",
                    snooze: true,
                    expires: d.dhuhr
                ))
            }
        }

        // Evening adhkār
        if let e = n["evening"] as? [String: Any],
           Store.boolVal(e["on"], default: false),
           !(smart && Store.boolVal(today?["evening"], default: false)) {
            let after = Int64(Store.intVal(e["after"], default: 30)) * minMs
            if (e["from"] as? String) == "maghrib" {
                out.append(Ev(
                    id: "e-\(key)",
                    at: d.maghrib + after,
                    ch: chAdhkar,
                    title: L.t("Evening adhkār", "أذكار المساء"),
                    text: L.t("Protect your night with remembrance.", "احفظ ليلتك بذكر الله."),
                    route: "#/c/evening",
                    action: L.t("Begin", "ابدأ"),
                    actionRoute: "#/r/evening/0",
                    snooze: true,
                    expires: d.isha + 90 * minMs
                ))
            } else {
                let magTxt = Store.fmtTime(cfg: cfg, opts: o, ms: d.maghrib)
                out.append(Ev(
                    id: "e-\(key)",
                    at: d.asr + after,
                    ch: chAdhkar,
                    title: L.t("Evening adhkār", "أذكار المساء"),
                    text: L.t(
                        "Protect your evening with remembrance. Maghrib is at \(magTxt).",
                        "احفظ مساءك بذكر الله. المغرب \(magTxt)."
                    ),
                    route: "#/c/evening",
                    action: L.t("Begin", "ابدأ"),
                    actionRoute: "#/r/evening/0",
                    snooze: true,
                    expires: d.isha + 90 * minMs
                ))
            }
        }

        // Sleep adhkār
        if let sl = n["sleep"] as? [String: Any],
           Store.boolVal(sl["on"], default: false),
           !(smart && Store.boolVal(today?["sleep"], default: false)) {
            var sh = 22
            var sm = 30
            let parts = ((sl["at"] as? String) ?? "22:30").split(separator: ":")
            if parts.count >= 2,
               let h0 = Int(parts[0].trimmingCharacters(in: .whitespaces)),
               let m0 = Int(parts[1].trimmingCharacters(in: .whitespaces)),
               (0...23).contains(h0), (0...59).contains(m0) {
                sh = h0
                sm = m0
            }
            if let sleepDate = cal.date(from: DateComponents(year: d.y, month: d.m, day: d.d, hour: sh, minute: sm, second: 0)) {
                out.append(Ev(
                    id: "s-\(key)",
                    at: Int64(sleepDate.timeIntervalSince1970 * 1000.0),
                    ch: chAdhkar,
                    title: L.t("Before you sleep", "قبل النوم"),
                    text: L.t("The three Quls, Āyat al-Kursī and the adhkār of sleep.", "المعوذات وآية الكرسي وأذكار النوم."),
                    route: "#/c/sleep",
                    action: L.t("Begin", "ابدأ"),
                    actionRoute: "#/r/sleep/0",
                    snooze: true,
                    expires: d.nextFajr
                ))
            }
        }

        // Ḍuḥā
        if let du = n["duha"] as? [String: Any],
           Store.boolVal(du["on"], default: false),
           !(smart && Store.boolVal(today?["duha"], default: false)) {
            let endTxt = Store.fmtTime(cfg: cfg, opts: o, ms: d.duhaEnd)
            out.append(Ev(
                id: "d-\(key)",
                at: d.duhaStart,
                ch: chSunnah,
                title: L.t("Ḍuḥā time", "وقت الضحى"),
                text: L.t(
                    "The window is open until \(endTxt). Two rakʿahs suffice.",
                    "يمتد الوقت إلى \(endTxt)، وتكفي ركعتان."
                ),
                route: "#/duha",
                action: nil,
                actionRoute: nil,
                snooze: false
            ))
        }

        // Cycle reminder (discreet wording on lock screen)
        if let cy = cfg["cycle"] as? [String: Any] {
            let cyOn = Store.boolVal(cy["on"], default: false)
            if !cyOn && key == (cy["next"] as? String) {
                out.append(Ev(
                    id: "cy-\(key)",
                    at: d.sunrise + 60 * minMs,
                    ch: chSunnah,
                    title: L.t("A gentle reminder", "تذكير لطيف"),
                    text: L.t("Tap to update your days.", "اضغطي لتحديث أيامك."),
                    route: "#/",
                    action: nil,
                    actionRoute: nil,
                    snooze: false
                ))
            }
            if cyOn && key == (cy["end"] as? String) {
                out.append(Ev(
                    id: "cz-\(key)",
                    at: d.dhuhr - 30 * minMs,
                    ch: chSunnah,
                    title: L.t("A gentle reminder", "تذكير لطيف"),
                    text: L.t("Your usual days are complete. Tap when you are ready.", "اكتملت أيام عادتك. اضغطي حين تكونين مستعدة."),
                    route: "#/",
                    action: nil,
                    actionRoute: nil,
                    snooze: false
                ))
            }
        }

        // Last third of the night & duʿāʾ journal nudges
        let jr = cfg["journal"] as? [String: Any]
        let jn = jr?["nudge"] as? [String: Any]
        let dua = (jr?["dua"] as? String) ?? ""
        let jNight = Store.boolVal(jn?["night"], default: false) && !dua.isEmpty
        let jFri = Store.boolVal(jn?["friday"], default: false) && !dua.isEmpty
        let ni = n["night"] as? [String: Any]
        if d.lastThird > 0 && d.nextFajr > d.lastThird && (Store.boolVal(ni?["on"], default: false) || jNight) {
            let offset = Int64(Store.intVal(ni?["off"], default: 0)) * minMs
            let beforeFajr = Int64(min(480, Store.intVal(ni?["beforeFajr"], default: 0)))
            let at = beforeFajr > 0
                ? max(d.lastThird, d.nextFajr - beforeFajr * minMs)
                : min(d.lastThird + offset, max(d.lastThird, d.nextFajr - 15 * minMs))
            out.append(Ev(
                id: "n-\(key)", at: at, ch: chSunnah,
                title: at < d.lastThird ? L.t("Last third starts soon", "يقترب الثلث الأخير")
                    : L.t("The last third of the night", "ثلث الليل الآخر"),
                text: L.t("Until Fajr · ", "حتى الفجر · ") + Store.fmtTime(cfg: cfg, opts: o, ms: d.nextFajr),
                route: "#/answered/third:\(d.lastThird)",
                action: jNight ? L.t("Your duʿāʾ list", "قائمة دعائك") : nil,
                actionRoute: jNight ? "#/journal" : nil, snooze: false,
                expires: at < d.lastThird ? d.lastThird : d.nextFajr
            ))
        }

        if let ja = jn?["adhan"] as? String, !dua.isEmpty, PrayerCalc.prayers.contains(ja), d.get(ja) > 0 {
            let adhan = d.get(ja)
            let known = Store.boolVal((cfg["iqama"] as? [String: Any])?["on"], default: false)
            let end = known ? Store.iqamaTime(cfg: cfg, opts: o, day: d, key: ja) : adhan + minMs
            if end > adhan {
                out.append(Ev(
                    id: "ja-\(key)", at: adhan, ch: chSunnah,
                    title: L.t("Duʿāʾ at adhān", "الدعاء عند الأذان"),
                    text: known ? L.t("Scheduled iqāmah · ", "الإقامة المجدولة · ") + Store.fmtTime(cfg: cfg, opts: o, ms: end) : "",
                    route: known ? "#/answered/iqamah:\(adhan)" : "#/journal",
                    action: known ? L.t("Your duʿāʾ list", "قائمة دعائك") : nil,
                    actionRoute: known ? "#/journal" : nil, snooze: false, expires: end
                ))
            }
        }

        if let rm = n["ramadan"] as? [String: Any] {
            let nx = PrayerCalc.dayAt(ms: nowMs, offset: off + 1, opts: o)
            let tomorrow = Store.hijriComponents(cfg: cfg, y: nx.y, m: nx.m, d: nx.d)
            if Store.boolVal(rm["ten"], default: true) && tomorrow.month == 9 && tomorrow.day >= 21 {
                out.append(Ev(
                    id: "rt-\(key)",
                    at: d.maghrib + 45 * minMs,
                    ch: chSunnah,
                    title: L.t("Night \(tomorrow.day) of Ramaḍān", "ليلة " + L.n("\(tomorrow.day)") + " من رمضان"),
                    text: L.t("Seek Laylat al-Qadr in the last ten nights.", "تحرَّ ليلة القدر في العشر الأواخر."),
                    route: "#/ramadan",
                    action: nil,
                    actionRoute: nil,
                    snooze: false
                ))
            }
            let today = Store.hijriComponents(cfg: cfg, y: d.y, m: d.m, d: d.d)
            if Store.boolVal(rm["fitr"], default: true) && !Store.boolVal(cfg["fitr"], default: false)
                && today.month == 9 && today.day == 28 {
                out.append(Ev(
                    id: "rz-\(key)",
                    at: d.asr,
                    ch: chSunnah,
                    title: L.t("Zakāt al-fiṭr", "زكاة الفطر"),
                    text: L.t("Give it before the ʿĪd prayer.", "تُؤدّى قبل صلاة العيد."),
                    route: "#/ramadan",
                    action: nil,
                    actionRoute: nil,
                    snooze: false
                ))
            }
            // after it: on the second of Shawwāl the days never logged, then once a week the fasts still owed
            // (Tuesday evening, and Saturday too in Shaʿbān)
            if let left = cfg["fasts"] as? [String: Any], Store.boolVal(rm["qada"], default: true),
               !excused, today.month != 9, tomorrow.month != 9 {
                let owed = Store.intVal(left["owed"], default: 0)
                let gaps = Store.intVal(left["gaps"], default: 0)
                let weekday = cal.component(.weekday, from: dhuhrDate) // Sunday = 1
                let planned = (cfg["fastPlan"] as? [String])?.contains(PrayerCalc.key(nx)) ?? false
                let fitting = !planned && !Store.noFastDay(cfg: cfg, y: nx.y, m: nx.m, d: nx.d)
                    && (weekday == 3 || (weekday == 7 && today.month == 8))
                if gaps > 0 && today.month == 10 && today.day == 2 {
                    out.append(Ev(
                        id: "rg-\(key)",
                        at: d.maghrib + 45 * minMs,
                        ch: chSunnah,
                        title: L.t("Your Ramaḍān record", "سجل رمضان"),
                        text: L.t("Days not logged: \(gaps). Did you fast them?", "أيام غير مسجّلة: " + L.n("\(gaps)") + ". هل صمتها؟"),
                        route: "#/ramadan",
                        action: nil,
                        actionRoute: nil,
                        snooze: false
                    ))
                } else if owed > 0 && fitting {
                    out.append(Ev(
                        id: "rq-\(key)",
                        at: d.maghrib + 45 * minMs,
                        ch: chSunnah,
                        title: L.t("Make-up fasts", "قضاء الصيام"),
                        text: L.t("Still to make up: \(owed). Would tomorrow suit you?", "المتبقي: " + L.n("\(owed)") + ". هل يناسبك الغد؟"),
                        route: "#/ramadan",
                        action: nil,
                        actionRoute: nil,
                        snooze: false
                    ))
                }
            }
        }

        if let rm = n["ramadan"] as? [String: Any], !excused {
            let nx = PrayerCalc.dayAt(ms: nowMs, offset: off + 1, opts: o)
            let imsak = Int64(Store.intVal(cfg["imsak"], default: 0)) * minMs
            if Store.boolVal(rm["suhoor"], default: true) && Store.hijriMonth(cfg: cfg, y: nx.y, m: nx.m, d: nx.d) == 9 {
                let suhoorMin = Int64(Store.intVal(rm["suhoorMin"], default: 45)) * minMs
                let endTxt = Store.fmtTime(cfg: cfg, opts: o, ms: nx.fajr - imsak)
                out.append(Ev(
                    id: "rs-\(key)",
                    at: nx.fajr - imsak - suhoorMin,
                    ch: chAdhkar,
                    title: L.t("Suḥūr", "السحور"),
                    text: L.t(
                        "Eat before \(endTxt). There is blessing in suḥūr.",
                        "تسحّر قبل \(endTxt)، فإن في السحور بركة."
                    ),
                    route: "#/ramadan",
                    action: nil,
                    actionRoute: nil,
                    snooze: false
                ))
            }
            if !maghribMerged && Store.boolVal(rm["iftar"], default: true) && isRamadanDay {
                let magTxt = Store.fmtTime(cfg: cfg, opts: o, ms: d.maghrib)
                out.append(Ev(
                    id: "ri-\(key)",
                    at: d.maghrib,
                    ch: chPrayer,
                    title: L.t("Ifṭār · ", "الإفطار · ") + magTxt,
                    text: L.t(
                        "Dhahabaẓ-ẓama’u wabtallatil-ʿurūq, wa thabatal-ajru in shā’ Allāh.",
                        "ذَهَبَ الظَّمَأُ وَابْتَلَّتِ العُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ"
                    ),
                    route: "#/ramadan",
                    action: L.t("Ifṭār duʿāʾ", "دعاء الإفطار"),
                    actionRoute: iftarDuaRoute,
                    snooze: false
                ))
            }
        }

        // Jumuʿah
        let fr = n["friday"] as? [String: Any]
        let ju = cfg["jumuah"] as? [String: Any]
        let kahfRead = key == (ju?["kahf"] as? String)
        if isFriday && Store.boolVal(fr?["on"], default: false) && !kahfRead {
            out.append(Ev(
                id: "fk-\(key)",
                at: d.sunrise + 120 * minMs,
                ch: chSunnah,
                title: L.t("Yawm al-Jumuʿah", "يوم الجمعة"),
                text: L.t("Read Sūrat al-Kahf and send abundant ṣalawāt upon the Prophet ﷺ.", "اقرأ سورة الكهف وأكثر من الصلاة على النبي ﷺ."),
                route: "#/kahf",
                action: L.t("Read al-Kahf", "اقرأ الكهف"),
                actionRoute: "#/kahf",
                snooze: false
            ))
        }
        if isFriday && d.fridayStart > 0 && (Store.boolVal(fr?["on"], default: false) || jFri) {
            out.append(Ev(
                id: "fh-\(key)", at: d.fridayStart, ch: chSunnah,
                title: L.t("Friday duʿāʾ", "دعاء الجمعة"),
                text: L.t("Seek the hour of response before sunset · ", "تحرّ ساعة الإجابة قبل الغروب · ")
                    + Store.fmtTime(cfg: cfg, opts: o, ms: d.sunset),
                route: "#/answered/friday:\(d.fridayStart)",
                action: L.t("Your duʿāʾ list", "قائمة دعائك"),
                actionRoute: "#/journal", snooze: false, expires: d.sunset
            ))
        }

        return out
    }

    /// Returns the soonest `limit` upcoming events sorted chronologically.
    static func upcoming(cfg: [String: Any], nowMs: Int64, days: Int = 10, limit: Int = maxScheduled) -> [Ev] {
        guard let opts = Store.opts(from: cfg) else { return [] }
        var all: [Ev] = []
        for off in -1..<max(0, days) {
            all.append(contentsOf: events(cfg: cfg, opts: opts, nowMs: nowMs, off: off))
        }
        let filtered = all
            // a reminder whose window has already closed when it would come (a morning one set after Dhuhr) is dropped
            .filter { $0.at > nowMs + 5_000 && ($0.expires == 0 || $0.expires > $0.at) }
            .sorted { $0.at < $1.at }
        return Array(filtered.prefix(limit))
    }

    func scheduleAll(store: Store = .shared, completion: (() -> Void)? = nil) {
        scheduleQueue.async { [weak self] in
            guard let self = self else {
                DispatchQueue.main.async { completion?() }
                return
            }
            self.registerCategories()
            let done = DispatchSemaphore(value: 0)
            let acceptedLock = NSLock()
            var nextAt: Int64 = 0
            func accepted(_ at: Int64) {
                acceptedLock.withLock { if nextAt == 0 || at < nextAt { nextAt = at } }
            }
            self.refreshAuthorizationStatus { _ in
                self.center.getPendingNotificationRequests { pending in
                    let cfg = store.config()
                    let nowMs = Int64(Date().timeIntervalSince1970 * 1000.0)
                    let list = self.isAuthorized ? Self.upcoming(cfg: cfg, nowMs: nowMs) : []
                    let snoozeWindows = self.isAuthorized ? Self.activeSnoozeWindows(cfg: cfg, nowMs: nowMs) : [:]
                    let snoozePrefix = "adhkar.snooze."
                    let snoozes = pending.filter { request in
                        guard request.identifier.hasPrefix(snoozePrefix),
                              let trigger = request.trigger as? UNTimeIntervalNotificationTrigger,
                              let date = trigger.nextTriggerDate() else { return false }
                        let evId = String(request.identifier.dropFirst(snoozePrefix.count))
                        guard let endMs = snoozeWindows[evId] else { return false }
                        let fireMs = Int64(date.timeIntervalSince1970 * 1000.0)
                        return fireMs > nowMs && fireMs < endMs
                    }
                    for request in snoozes {
                        if let trigger = request.trigger as? UNTimeIntervalNotificationTrigger,
                           let date = trigger.nextTriggerDate() {
                            accepted(Int64(date.timeIntervalSince1970 * 1000.0))
                        }
                    }
                    let normal = list.prefix(max(0, Self.maxScheduled - snoozes.count))
                    let retained = Set(normal.map { "adhkar.\($0.id)" } + snoozes.map(\.identifier))
                    let stale = pending.map(\.identifier).filter {
                        $0.hasPrefix("adhkar.") && $0 != "adhkar.test" && !retained.contains($0)
                    }
                    self.center.removePendingNotificationRequests(withIdentifiers: stale)
                    var greg = Calendar(identifier: .gregorian)
                    greg.timeZone = TimeZone.current
                    let group = DispatchGroup()
                    for ev in normal {
                        let triggerDate = Date(timeIntervalSince1970: Double(ev.at) / 1000.0)
                        var comps = greg.dateComponents([.year, .month, .day, .hour, .minute, .second], from: triggerDate)
                        comps.calendar = greg
                        comps.timeZone = greg.timeZone
                        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: false)
                        let req = UNNotificationRequest(identifier: "adhkar.\(ev.id)", content: self.makeContent(for: ev), trigger: trigger)
                        group.enter()
                        self.center.add(req) { error in
                            if error == nil { accepted(ev.at) }
                            group.leave()
                        }
                    }
                    group.notify(queue: .global(qos: .utility)) { done.signal() }
                }
            }
            _ = done.wait(timeout: .now() + 15)
            store.nextReminderAt = acceptedLock.withLock { nextAt }

            DispatchQueue.main.async {
                completion?()
            }
        }
    }

    func testReminder(title: String, body: String, store: Store = .shared) -> Bool {
        guard isAuthorized else { return false }
        let cfg = store.config()
        let notif = cfg["notif"] as? [String: Any]
        let useAdhan = Store.boolVal(notif?["adhan"], default: true)
        let ev = Ev(
            id: "test-reminder",
            at: Int64(Date().timeIntervalSince1970 * 1000.0) + 1_000,
            ch: useAdhan ? Self.chAdhan : Self.chPrayer,
            title: title,
            text: body,
            route: "#/settings/notifications",
            action: nil,
            actionRoute: nil,
            snooze: false
        )
        let content = makeContent(for: ev)
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        let req = UNNotificationRequest(identifier: "adhkar.test", content: content, trigger: trigger)
        center.add(req, withCompletionHandler: nil)
        return true
    }

    static func activeSnoozeWindows(cfg: [String: Any], nowMs: Int64) -> [String: Int64] {
        guard let opts = Store.opts(from: cfg) else { return [:] }
        var out: [String: Int64] = [:]
        for ev in (-1...0).flatMap({ events(cfg: cfg, opts: opts, nowMs: nowMs, off: $0) }) {
            if ev.snooze && ev.at <= nowMs && nowMs < ev.endMs {
                out[ev.id] = ev.endMs
            }
        }
        return out
    }

    static func snoozeEvents(cfg: [String: Any], nowMs: Int64) -> [Ev] {
        guard let opts = Store.opts(from: cfg) else { return [] }
        let snoozeAt = nowMs + 15 * minMs
        return (-1...0).flatMap { events(cfg: cfg, opts: opts, nowMs: nowMs, off: $0) }
            .filter { $0.snooze && $0.at <= nowMs && nowMs < $0.endMs && snoozeAt < $0.endMs }
    }

    func scheduleSnooze(from userInfo: [AnyHashable: Any], store: Store = .shared) {
        guard let id = userInfo["id"] as? String else { return }
        scheduleQueue.async {
            guard self.isAuthorized else { return }
            let nowMs = Int64(Date().timeIntervalSince1970 * 1000.0)
            guard let source = Self.snoozeEvents(cfg: store.config(), nowMs: nowMs).first(where: { $0.id == id }) else { return }
            let ev = Ev(
                id: id, at: nowMs + 15 * Self.minMs, ch: source.ch, title: source.title,
                text: source.text, route: source.route, action: source.action,
                actionRoute: source.actionRoute, snooze: false
            )
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 15 * 60, repeats: false)
            let req = UNNotificationRequest(identifier: "adhkar.snooze.\(id)", content: self.makeContent(for: ev), trigger: trigger)
            self.center.add(req) { error in
                if error == nil { self.scheduleAll(store: store) }
            }
        }
    }

    func makeContent(for ev: Ev) -> UNMutableNotificationContent {
        let content = UNMutableNotificationContent()
        content.title = ev.title
        content.body = ev.text
        switch ev.ch {
        case Self.chAdhan:
            content.sound = UNNotificationSound(named: UNNotificationSoundName("adhan_takbir.caf"))
        case Self.chPrayer:
            content.sound = UNNotificationSound(named: UNNotificationSoundName("tap.caf"))
        default:
            content.sound = .default
        }

        var info: [String: String] = [
            "id": ev.id,
            "ch": ev.ch,
            "title": ev.title,
            "text": ev.text,
            "route": ev.route
        ]
        if let ar = ev.actionRoute {
            info["actionRoute"] = ar
        }

        if (ev.ch == Self.chAdhan || ev.ch == Self.chPrayer),
           ev.id.hasPrefix("p-"),
           ev.id.count > 13 {
            // p-<prayer>-YYYY-MM-DD
            let day = String(ev.id.suffix(10))
            let start = ev.id.index(ev.id.startIndex, offsetBy: 2)
            let end = ev.id.index(ev.id.endIndex, offsetBy: -11)
            if start < end {
                info["prayer"] = String(ev.id[start..<end])
                info["day"] = day
                content.categoryIdentifier = ev.actionRoute == Self.iftarDuaRoute ? Self.catIftarPrayer : Self.catPrayer
            }
        } else if ev.snooze {
            content.categoryIdentifier = Self.catAdhkar
        } else if ev.actionRoute != nil {
            content.categoryIdentifier = Self.catAction
        }

        content.userInfo = info
        return content
    }
}
