import CoreLocation
import SwiftUI
import WatchConnectivity
import WatchKit

/// Adhkār for Apple Watch (watchOS 9+): OLED black-and-gold companion uniquely built for the wrist.
/// Shares PrayerCalc.swift directly with the iPhone app and reconciles state via WatchConnectivity.
@main
struct AdhkarWatchApp: App {
    @StateObject private var model = WatchModel()

    var body: some Scene {
        WindowGroup {
            if #available(watchOS 10.0, *) {
                TabView {
                    WatchPrayerView(model: model)
                    WatchTasbihView(model: model)
                    WatchQiblaView(model: model)
                }
                .tabViewStyle(.verticalPage)
            } else {
                TabView {
                    WatchPrayerView(model: model)
                    WatchTasbihView(model: model)
                    WatchQiblaView(model: model)
                }
                .tabViewStyle(.page)
            }
        }
    }
}

final class WatchModel: NSObject, ObservableObject, WCSessionDelegate, CLLocationManagerDelegate {
    struct Phrase { let ar: String; let tr: String; let target: Int }

    static let phrases: [Phrase] = [
        Phrase(ar: "سُبْحَانَ اللَّهِ", tr: "Subḥānallāh", target: 33),
        Phrase(ar: "الْحَمْدُ لِلَّهِ", tr: "Alḥamdulillāh", target: 33),
        Phrase(ar: "اللَّهُ أَكْبَرُ", tr: "Allāhu akbar", target: 34),
        Phrase(ar: "لَا إِلَٰهَ إِلَّا اللَّهُ", tr: "Lā ilāha illallāh", target: 100),
        Phrase(ar: "أَسْتَغْفِرُ اللَّهَ", tr: "Astaghfirullāh", target: 100)
    ]

    @Published var hasLocation: Bool = false
    @Published var lat: Double = 21.4225
    @Published var lng: Double = 39.8262
    @Published var tz: String = "Asia/Riyadh"
    @Published var method: String = "makkah"
    @Published var asr: String = "std"
    @Published var highLat: String = "angle"
    @Published var adj: [Int] = [0, 0, 0, 0, 0, 0]
    @Published var place: String = "Open Adhkār on iPhone"
    @Published var ar: Bool = false
    @Published var trackPrayers: Bool = true
    @Published var prayed: Set<String> = []
    @Published var excused: Set<String> = []
    @Published var phraseIdx: Int = 0
    @Published var tasbihCount: Int = 0
    @Published var trueHeading: Double = 0
    @Published var hasTrueHeading: Bool = false

    private let locMgr = CLLocationManager()
    private var lastAligned = false
    private var pendingKeys: Set<String> = []

    override init() {
        super.init()
        loadSaved()
        if WCSession.isSupported() {
            WCSession.default.delegate = self
            WCSession.default.activate()
        }
        locMgr.delegate = self
    }

    private func loadSaved() {
        let d = UserDefaults.standard
        if let saved = d.stringArray(forKey: "watch.prayed") { prayed = Set(saved) }
        if let pend = d.stringArray(forKey: "watch.pending") { pendingKeys = Set(pend) }
        if let raw = d.string(forKey: "watch.config") { applyConfig(raw) }
        tasbihCount = d.integer(forKey: "watch.count")
        phraseIdx = d.integer(forKey: "watch.phrase") % Self.phrases.count
    }

    private func persistPrayed() {
        UserDefaults.standard.set(Array(prayed.sorted().suffix(30)), forKey: "watch.prayed")
        UserDefaults.standard.set(Array(pendingKeys), forKey: "watch.pending")
    }

    func opts() -> PrayerCalc.Opts {
        var o = PrayerCalc.Opts()
        o.lat = lat; o.lng = lng; o.tz = tz
        o.method = method; o.asr = asr; o.highLat = highLat; o.adj = adj
        return o
    }

    func prayerName(_ k: String) -> String {
        switch k {
        case "fajr": return ar ? "الفجر" : "Fajr"
        case "sunrise": return ar ? "الشروق" : "Sunrise"
        case "dhuhr": return ar ? "الظهر" : "Dhuhr"
        case "asr": return ar ? "العصر" : "ʿAṣr"
        case "maghrib": return ar ? "المغرب" : "Maghrib"
        default: return ar ? "العشاء" : "ʿIshāʾ"
        }
    }

    func nextPrayer(now: Date = Date()) -> (name: String, at: Date, progress: Double, dayKey: String, curPrayer: String?, curDayKey: String) {
        let o = opts()
        let ms = Int64(now.timeIntervalSince1970 * 1000.0)
        let d = PrayerCalc.dayAt(ms: ms, offset: 0, opts: o)
        let tm = PrayerCalc.dayAt(ms: ms, offset: 1, opts: o)
        let yd = PrayerCalc.dayAt(ms: ms, offset: -1, opts: o)
        var nk = "fajr"; var nat = tm.fajr; var prevAt = yd.isha
        if yd.isha > ms {
            nk = "isha"; nat = yd.isha; prevAt = yd.maghrib
        } else {
            for k in PrayerCalc.order {
                let t = d.get(k)
                if t > ms && nat == tm.fajr { nk = k; nat = t }
                if t <= ms { prevAt = t }
            }
        }
        /* Match web/Android: before Fajr = yesterday's ʿIshāʾ; between Sunrise and Dhuhr = no active obligatory prayer */
        let curP: String?
        let curDK: String
        if ms < d.fajr {
            curP = "isha"; curDK = PrayerCalc.key(yd)
        } else if ms < d.sunrise {
            curP = "fajr"; curDK = PrayerCalc.key(d)
        } else if ms < d.dhuhr {
            curP = nil; curDK = PrayerCalc.key(d)
        } else {
            curDK = PrayerCalc.key(d)
            if ms >= d.isha { curP = "isha" }
            else if ms >= d.maghrib { curP = "maghrib" }
            else if ms >= d.asr { curP = "asr" }
            else { curP = "dhuhr" }
        }
        let frac = max(0, min(1, Double(ms - prevAt) / max(1, Double(nat - prevAt))))
        return (prayerName(nk), Date(timeIntervalSince1970: Double(nat) / 1000.0), frac, PrayerCalc.key(d), curP, curDK)
    }

    func toggleCurrentPrayer(now: Date = Date()) {
        guard hasLocation && trackPrayers else { return }
        let info = nextPrayer(now: now)
        guard let cur = info.curPrayer else { return }
        let key = "\(info.curDayKey)|\(cur)"
        if excused.contains(key) { return }
        let on: Bool
        if prayed.contains(key) { prayed.remove(key); on = false }
        else { prayed.insert(key); on = true }
        pendingKeys.insert(key)
        persistPrayed()
        WKInterfaceDevice.current().play(on ? .success : .click)
        flushPending()
    }

    private func flushPending() {
        guard WCSession.isSupported(), WCSession.default.activationState == .activated else { return }
        for key in pendingKeys {
            let parts = key.split(separator: "|")
            guard parts.count == 2 else { continue }
            WCSession.default.transferUserInfo([
                "kind": "prayed",
                "day": String(parts[0]),
                "prayer": String(parts[1]),
                "on": prayed.contains(key)
            ])
        }
    }

    func bumpTasbih(_ delta: Int) {
        let tgt = Self.phrases[phraseIdx].target
        tasbihCount = max(0, tasbihCount + delta)
        UserDefaults.standard.set(tasbihCount, forKey: "watch.count")
        let milestone = delta > 0 && (tasbihCount == tgt || tasbihCount % 33 == 0)
        WKInterfaceDevice.current().play(milestone ? .notification : .click)
    }

    func nextPhrase() {
        phraseIdx = (phraseIdx + 1) % Self.phrases.count
        tasbihCount = 0
        UserDefaults.standard.set(phraseIdx, forKey: "watch.phrase")
        UserDefaults.standard.set(0, forKey: "watch.count")
        WKInterfaceDevice.current().play(.click)
    }

    func startCompass() {
        locMgr.requestWhenInUseAuthorization()
        /* CoreLocation requires location updates alongside heading updates to compute calibrated trueHeading */
        locMgr.desiredAccuracy = kCLLocationAccuracyKilometer
        locMgr.startUpdatingLocation()
        if CLLocationManager.headingAvailable() { locMgr.startUpdatingHeading() }
    }
    func stopCompass() {
        locMgr.stopUpdatingHeading()
        locMgr.stopUpdatingLocation()
    }

    func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
        /* Require calibrated trueHeading (>= 0) before firing Qibla alignment haptics */
        guard newHeading.trueHeading >= 0 else {
            DispatchQueue.main.async { self.hasTrueHeading = false }
            return
        }
        let hd = newHeading.trueHeading
        DispatchQueue.main.async {
            self.trueHeading = hd
            self.hasTrueHeading = true
            let qb = PrayerCalc.qibla(lat: self.lat, lng: self.lng)
            let diff = abs(((qb - hd + 540).truncatingRemainder(dividingBy: 360)) - 180)
            let aligned = diff <= 5.0
            if aligned && !self.lastAligned { WKInterfaceDevice.current().play(.success) }
            self.lastAligned = aligned
        }
    }

    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        guard activationState == .activated else { return }
        DispatchQueue.main.async { self.flushPending() }
    }

    func session(_ session: WCSession, didReceiveApplicationContext applicationContext: [String: Any]) {
        if let raw = applicationContext["config"] as? String {
            UserDefaults.standard.set(raw, forKey: "watch.config")
            DispatchQueue.main.async { self.applyConfig(raw) }
        }
    }

    private func applyConfig(_ raw: String) {
        guard let data = raw.data(using: .utf8),
              let cfg = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return }
        ar = (cfg["lang"] as? String) == "ar"
        trackPrayers = (cfg["trackPrayers"] as? Bool) ?? true
        if let loc = cfg["loc"] as? [String: Any],
           let la = (loc["lat"] as? NSNumber)?.doubleValue,
           let lo = (loc["lng"] as? NSNumber)?.doubleValue {
            lat = la; lng = lo; hasLocation = true
            if let z = loc["tz"] as? String { tz = z }
            if let nm = loc["name"] as? String { place = nm }
        }
        if let calc = cfg["calc"] as? [String: Any] {
            if let m = calc["method"] as? String { method = m }
            if let a = calc["asr"] as? String { asr = a }
            if let h = calc["highLat"] as? String { highLat = h }
            if let adjMap = calc["adj"] as? [String: Any] {
                var arr = [0, 0, 0, 0, 0, 0]
                for (i, k) in PrayerCalc.order.enumerated() {
                    if let n = adjMap[k] as? NSNumber { arr[i] = n.intValue }
                }
                adj = arr
            }
        }
        for dayField in ["today", "yesterday"] {
            if let obj = cfg[dayField] as? [String: Any], let dk = obj["key"] as? String {
                let pMap = (obj["prayed"] as? [String: Any]) ?? [:]
                let eMap = (obj["excused"] as? [String: Any]) ?? [:]
                for k in PrayerCalc.prayers {
                    let id = "\(dk)|\(k)"
                    let remoteOn = pMap[k] != nil
                    if pendingKeys.contains(id) {
                        /* Only clear pending once phone reflects the wrist check-off; never let stale phone overwrite it */
                        if remoteOn == prayed.contains(id) { pendingKeys.remove(id) }
                    } else {
                        if remoteOn { prayed.insert(id) } else { prayed.remove(id) }
                    }
                    if eMap[k] != nil { excused.insert(id) } else { excused.remove(id) }
                }
            }
        }
        persistPrayed()
    }
}

struct WatchPrayerView: View {
    @Environment(\.isLuminanceReduced) private var dimmed
    @ObservedObject var model: WatchModel
    private let gold = Color(red: 0.945, green: 0.835, blue: 0.620)
    private let jade = Color(red: 0.498, green: 0.878, blue: 0.733)

    var body: some View {
        TimelineView(.everyMinute) { ctx in
            let info = model.nextPrayer(now: ctx.date)
            ZStack {
                Circle()
                    .stroke(gold.opacity(dimmed ? 0.08 : 0.18), lineWidth: 6)
                    .padding(4)
                if model.hasLocation {
                    Circle()
                        .trim(from: 0, to: info.progress)
                        .stroke(gold.opacity(dimmed ? 0.35 : 1.0), style: StrokeStyle(lineWidth: 6, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                        .padding(4)
                }
                VStack(spacing: 3) {
                    Text(model.place)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                    if model.hasLocation {
                        Text(info.name)
                            .font(.system(size: 20, weight: .bold, design: .serif))
                            .foregroundStyle(gold.opacity(dimmed ? 0.6 : 1.0))
                        if !dimmed {
                            Text(info.at, style: .timer)
                                .font(.system(size: 17, weight: .bold).monospacedDigit())
                        }
                        Text(info.at, style: .time)
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                        if model.trackPrayers {
                            Button(action: { model.toggleCurrentPrayer(now: ctx.date) }) {
                                VStack(spacing: 3) {
                                    if let cur = info.curPrayer, !model.excused.contains("\(info.curDayKey)|\(cur)") {
                                        let done = model.prayed.contains("\(info.curDayKey)|\(cur)")
                                        let prefix = done ? "✓ " : (model.ar ? "سجّل " : "Mark ")
                                        Text("\(prefix)\(model.prayerName(cur))")
                                            .font(.system(size: 10, weight: .semibold))
                                            .foregroundStyle(done ? jade : gold.opacity(0.85))
                                    }
                                    HStack(spacing: 6) {
                                        ForEach(PrayerCalc.prayers, id: \.self) { p in
                                            Circle()
                                                .fill(model.prayed.contains("\(info.dayKey)|\(p)") ? jade : Color.white.opacity(0.25))
                                                .frame(width: 6, height: 6)
                                        }
                                    }
                                }
                                .padding(.top, 2)
                            }
                            .buttonStyle(.plain)
                        }
                    } else {
                        Text(model.ar ? "افتح الأذكار على الآيفون" : "Set location on iPhone")
                            .font(.caption2)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                            .padding(.horizontal, 12)
                    }
                }
            }
        }
    }
}

struct WatchTasbihView: View {
    @Environment(\.isLuminanceReduced) private var dimmed
    @ObservedObject var model: WatchModel
    @State private var crownVal: Double = 0
    @State private var lastStep: Int = 0
    private let gold = Color(red: 0.945, green: 0.835, blue: 0.620)

    var body: some View {
        let phrase = WatchModel.phrases[model.phraseIdx]
        let frac = min(1.0, Double(model.tasbihCount % phrase.target == 0 && model.tasbihCount > 0 ? phrase.target : model.tasbihCount % phrase.target) / Double(phrase.target))
        ZStack {
            Circle().stroke(gold.opacity(dimmed ? 0.08 : 0.18), lineWidth: 6).padding(4)
            Circle()
                .trim(from: 0, to: frac)
                .stroke(gold.opacity(dimmed ? 0.35 : 1.0), style: StrokeStyle(lineWidth: 6, lineCap: .round))
                .rotationEffect(.degrees(-90))
                .animation(.spring(response: 0.3, dampingFraction: 0.82), value: frac)
                .padding(4)
            VStack(spacing: 2) {
                Button(action: { model.nextPhrase() }) {
                    Text(phrase.ar)
                        .font(.system(size: 18, weight: .bold))
                        .minimumScaleFactor(0.6)
                        .lineLimit(1)
                        .foregroundStyle(gold)
                        .padding(.horizontal, 14)
                }
                .buttonStyle(.plain)
                Text("\(model.tasbihCount)")
                    .font(.system(size: 40, weight: .bold).monospacedDigit())
                Text(model.ar ? "من \(phrase.target)" : "\(phrase.tr) · \(phrase.target)")
                    .font(.caption2)
                    .foregroundStyle(.secondary)
                    .lineLimit(1)
            }
        }
        .focusable(true)
        .digitalCrownRotation($crownVal, from: -1000, through: 1000, by: 1, sensitivity: .medium, isContinuous: true, isHapticFeedbackEnabled: false)
        .onChange(of: crownVal) { newValue in
            let step = Int(newValue.rounded())
            if step != lastStep {
                model.bumpTasbih(step > lastStep ? 1 : -1)
                lastStep = step
            }
        }
        .contentShape(Circle())
        .onTapGesture { model.bumpTasbih(1) }
        .onLongPressGesture(minimumDuration: 1.2) {
            model.tasbihCount = 0
            UserDefaults.standard.set(0, forKey: "watch.count")
            WKInterfaceDevice.current().play(.notification)
        }
    }
}

struct WatchQiblaView: View {
    @ObservedObject var model: WatchModel
    @State private var displayRel: Double = 0
    @State private var hasInitAngle = false
    private let gold = Color(red: 0.945, green: 0.835, blue: 0.620)
    private let jade = Color(red: 0.498, green: 0.878, blue: 0.733)

    private func updateAngle(_ target: Double) {
        if !hasInitAngle {
            displayRel = target
            hasInitAngle = true
            return
        }
        let delta = ((target - displayRel + 540).truncatingRemainder(dividingBy: 360) + 360).truncatingRemainder(dividingBy: 360) - 180
        withAnimation(.easeOut(duration: 0.18)) {
            displayRel += delta
        }
    }

    var body: some View {
        let qb = PrayerCalc.qibla(lat: model.lat, lng: model.lng)
        let rel = model.hasTrueHeading ? (qb - model.trueHeading) : qb
        let diff = abs(((qb - model.trueHeading + 540).truncatingRemainder(dividingBy: 360)) - 180)
        let aligned = model.hasTrueHeading && diff <= 5.0
        GeometryReader { geo in
            let r = min(geo.size.width, geo.size.height) * 0.5
            ZStack {
                Circle()
                    .stroke(aligned ? jade : gold.opacity(0.25), lineWidth: 5)
                    .padding(6)
                Image(systemName: "location.north.fill")
                    .font(.system(size: max(18, r * 0.28)))
                    .foregroundStyle(aligned ? jade : gold)
                    .offset(y: -r * 0.62)
                    .rotationEffect(.degrees(hasInitAngle ? displayRel : rel))
                VStack(spacing: 2) {
                    Text(aligned ? (model.ar ? "نحو القبلة" : "Facing Qibla") : (model.ar ? "القبلة" : "Qibla"))
                        .font(.caption2.bold())
                        .foregroundStyle(aligned ? jade : gold)
                    Text("\(Int(qb.rounded()))°")
                        .font(.title3.bold().monospacedDigit())
                    if !model.hasTrueHeading {
                        Text(model.ar ? "معايرة…" : "Calibrating…")
                            .font(.system(size: 10))
                            .foregroundStyle(.secondary)
                    }
                }
            }
            .frame(width: geo.size.width, height: geo.size.height)
        }
        .onAppear {
            model.startCompass()
            updateAngle(rel)
        }
        .onChange(of: rel) { newVal in
            updateAngle(newVal)
        }
        .onDisappear { model.stopCompass() }
    }
}
