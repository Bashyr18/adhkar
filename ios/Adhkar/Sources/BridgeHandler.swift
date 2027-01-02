import Foundation
import UIKit

/// UI operations provided by `MainViewController` to `BridgeHandler`.
protocol BridgeHost: AnyObject {
    func evalJS(_ code: String)
    func setCanBack(_ can: Bool)
    func onPageReady(ms: Double)
    func isSystemDark() -> Bool
    func setSystemBars(light: Bool)
    func setIsland(_ on: Bool)
    func shareText(_ text: String)
    func shareImage(base64: String, text: String)
    func openExternalURL(_ urlString: String)
    func printPage(name: String)
    func exportFile(name: String, text: String)
    func importFile()
    func openAppSettings(which: String)
}

/// Handles every `window.AndroidBridge` method on iOS, keeping 1:1 parity with Android `MainActivity.java`
/// and Windows `bridge.rs` (verified by `tools/bridge-check.js`).
final class BridgeHandler {
    private weak var host: BridgeHost?
    private let store: Store
    private let scheduler: Scheduler
    let audio: AudioManager
    let location: LocationCompass
    let notebook = NotebookBiometrics()

    private let syncQueue = DispatchQueue(label: "com.adhkar.app.sync", qos: .utility)

    init(host: BridgeHost, store: Store = .shared, scheduler: Scheduler = .shared) {
        self.host = host
        self.store = store
        self.scheduler = scheduler
        let send: (String) -> Void = { [weak host] code in
            host?.evalJS(code)
        }
        self.audio = AudioManager(store: store, sendJS: send)
        self.location = LocationCompass(sendJS: send)
    }

    /// Synchronous bridge call invoked via `window.prompt('__adhkar__:<fn>', argsJSON)`.
    /// Returns JSON `{"r": <value>}` or `nil` for void.
    func callSync(name: String, argsJSON: String) -> String? {
        let args = parseArgs(argsJSON)
        guard let result = dispatch(name: name, args: args, synchronousSave: true) else {
            return nil
        }
        return encodeResult(result)
    }

    /// Asynchronous fire-and-forget call invoked via `WKScriptMessageHandler`.
    func callAsync(name: String, args: [Any]) {
        _ = dispatch(name: name, args: args, synchronousSave: false)
    }

    func dispatch(name: String, args: [Any], synchronousSave: Bool) -> Any? {
        func str(_ i: Int) -> String {
            guard i < args.count else { return "" }
            return args[i] as? String ?? ""
        }
        func bool(_ i: Int) -> Bool {
            guard i < args.count else { return false }
            if let b = args[i] as? Bool { return b }
            if let n = args[i] as? NSNumber { return n.boolValue }
            return false
        }
        func num(_ i: Int) -> Double {
            guard i < args.count else { return 0 }
            if let d = args[i] as? Double { return d }
            if let n = args[i] as? NSNumber { return n.doubleValue }
            return 0
        }

        switch name {
        case "notebookBioType":
            return notebook.type()
        case "notebookBio":
            notebook.request(action: str(0), id: str(1), salt: str(2), key: str(3), arabic: bool(4)) {
                [weak self] request, result in
                self?.host?.evalJS("window.__native&&__native.onNotebookBio&&__native.onNotebookBio(\(AudioManager.jsQuote(request)),\(AudioManager.jsQuote(result)))")
            }
            return nil
        // Android-only platform controls: benign no-ops on iOS (UI guarded by window.ADHKAR_IOS)
        case "openOverlay", "openOverlayNote", "openDndAccess", "openBattery", "keyboard", "volumeKeys", "audioHold", "audioSession", "updateCheck", "updateGet":
            return nil
        case "overlayOk", "dndOk", "batteryOk":
            return true
        case "setAlarm", "pinWidget", "canSaveImage", "saveImage", "wallCan", "wallSet", "wallSave", "wallMine", "wallSetDesk", "canKeepCopy", "keepCopy", "cardHas", "cardSave", "reciteStart", "reciteCmd", "reciteState", "reciteReading", "reciteSay":
            return false
        case "takeNudgeTally":
            return "{}"
        case "updateCan":
            return ""
        case "weather":
            askWeather(lat: num(0), lng: num(1))
            return nil

        // Navigation & lifecycle
        case "setCanBack":
            host?.setCanBack(bool(0))
            return nil
        case "ready":
            host?.onPageReady(ms: num(0))
            return nil
        case "version":
            return (Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String) ?? "ios"
        case "systemDark":
            return host?.isSystemDark() ?? false

        // Durable state mirror
        case "saveState":
            let json = str(0)
            let seq = UInt64(max(0, num(1)))
            store.saveState(json, seq: seq, synchronous: synchronousSave)
            return nil
        case "loadState":
            return store.loadState() ?? NSNull()

        // Device feedback & display
        case "haptic":
            triggerHaptic(str(0))
            return nil
        case "keepAwake":
            let on = bool(0)
            DispatchQueue.main.async {
                UIApplication.shared.isIdleTimerDisabled = on
            }
            return nil
        case "setSystemBars":
            host?.setSystemBars(light: bool(0))
            return nil
        case "island":
            host?.setIsland(bool(0))
            return nil

        // Sharing, links & printing
        case "shareText":
            host?.shareText(str(0))
            return nil
        case "shareImage":
            host?.shareImage(base64: str(0), text: str(1))
            return nil
        case "openUrl":
            host?.openExternalURL(str(0))
            return nil
        case "printPage":
            host?.printPage(name: str(0))
            return nil

        // Backup export & import
        case "exportFile":
            host?.exportFile(name: str(0), text: str(1))
            return nil
        case "importFile":
            host?.importFile()
            return nil

        // Recited audio downloads & playback
        case "audioHave":
            return audio.have(namesJSON: str(0))
        case "audioUsage":
            return audio.usage()
        case "audioDownload":
            audio.download(listJSON: str(0), tag: str(1))
            return nil
        case "audioCancel":
            audio.cancelDownload()
            return nil
        case "audioDeleteAll":
            audio.deleteAll()
            return nil
        case "audioPlay":
            audio.play(namesJSON: str(0), speed: num(1))
            return nil
        case "audioMore":
            audio.more(namesJSON: str(0))
            return nil
        case "audioPause":
            audio.pause()
            return nil
        case "audioResume":
            audio.resume()
            return nil
        case "audioRate":
            audio.setRate(num(0))
            return nil
        case "audioStop":
            audio.stop()
            return nil
        case "mediaFloat": return nil // No arbitrary overlay windows on iOS
        case "audioMeta":
            audio.setMeta(title: str(0), sub: str(1))
            return nil
        case "lanSync":
            performLanSync(urlStr: str(0), authTag: str(1), json: str(2), reqId: str(3))
            return nil
        case "liveActivity":
            LiveActivityManager.handle(json: str(0))
            return nil
        case "previewAdhan":
            return audio.previewAdhan()

        // Reminders & notification events
        case "sync":
            let json = str(0)
            store.saveConfig(json)
            syncQueue.async { [weak self] in
                self?.scheduler.scheduleAll()
            }
            return nil
        case "takeTrackerEvents":
            return store.takeTrackerEvents()
        case "takeWidgetEvents":
            return store.takeWidgetEvents()
        case "shelf":
            return nil
        case "takeShelfEvents":
            return "[]"
        case "requestNotifications":
            return scheduler.requestAuthorization { [weak self] granted in
                self?.host?.evalJS("__native.onPermission&&__native.onPermission('notifications',\(granted ? "true" : "false"))")
            }
        case "notificationState":
            return scheduler.notificationStateJSON(store: store)
        case "testReminder":
            return scheduler.testReminder(title: str(0), body: str(1), store: store)
        case "openSettings":
            host?.openAppSettings(which: str(0))
            return nil

        // Location & Qibla compass
        case "startCompass":
            location.startCompass()
            return nil
        case "stopCompass":
            location.stopCompass()
            return nil
        case "locateQuiet":
            return location.locateQuiet()
        case "requestLocation":
            location.requestLocation()
            return nil

        default:
            return nil
        }
    }

    private final class LanSyncDelegate: NSObject, URLSessionDataDelegate {
        let cap: Int
        let finish: (String) -> Void
        private var buf = Data()
        private var overflow = false
        private var done = false

        init(cap: Int, finish: @escaping (String) -> Void) {
            self.cap = cap
            self.finish = finish
        }

        func urlSession(_ session: URLSession, task: URLSessionTask, willPerformHTTPRedirection response: HTTPURLResponse, newRequest request: URLRequest, completionHandler: @escaping (URLRequest?) -> Void) {
            /* Strictly block all redirects so a LAN endpoint can never redirect off-LAN */
            completionHandler(nil)
        }

        func urlSession(_ session: URLSession, dataTask: URLSessionDataTask, didReceive data: Data) {
            if buf.count + data.count > cap {
                overflow = true
                dataTask.cancel()
                return
            }
            buf.append(data)
        }

        func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
            guard !done else { return }
            done = true
            session.finishTasksAndInvalidate()
            if overflow {
                finish("{\"error\":\"Response too large\"}")
            } else if error == nil, let text = String(data: buf, encoding: .utf8), !text.isEmpty {
                finish(text)
            } else {
                finish("{\"error\":\"Could not reach computer on this Wi-Fi\"}")
            }
        }
    }

    private func performLanSync(urlStr: String, authTag: String, json: String, reqId: String) {
        let sendResp: (String) -> Void = { [weak self] raw in
            let qId = AudioManager.jsQuote(reqId)
            let quoted = AudioManager.jsQuote(raw)
            self?.host?.evalJS("__native.onLanSync&&__native.onLanSync(\(qId),\(quoted))")
        }
        guard let u = URL(string: urlStr),
              u.scheme == "http",
              u.user == nil, u.password == nil, u.query == nil,
              let host = u.host,
              let port = u.port, port >= 1024 && port <= 65535,
              Self.isPrivateLiteralIpv4(host),
              u.path == "/hello" || u.path == "/exchange" else {
            sendResp("{\"error\":\"Local Wi-Fi address required\"}")
            return
        }
        let isPost = u.path == "/exchange"
        var req = URLRequest(url: u)
        req.httpMethod = isPost ? "POST" : "GET"
        req.timeoutInterval = 12
        if isPost {
            let body = Data(json.utf8)
            guard body.count <= 4 * 1024 * 1024 else {
                sendResp("{\"error\":\"Backup too large\"}")
                return
            }
            let safeTag = authTag.filter { $0.isHexDigit }
            req.setValue(safeTag, forHTTPHeaderField: "X-Adhkar-Auth")
            req.setValue("application/json", forHTTPHeaderField: "Content-Type")
            req.httpBody = body
        }
        let cfg = URLSessionConfiguration.ephemeral
        cfg.timeoutIntervalForRequest = 12
        cfg.timeoutIntervalForResource = 14
        let delegate = LanSyncDelegate(cap: isPost ? 4 * 1024 * 1024 : 32 * 1024, finish: sendResp)
        let session = URLSession(configuration: cfg, delegate: delegate, delegateQueue: nil)
        session.dataTask(with: req).resume()
    }

    private static func isPrivateLiteralIpv4(_ h: String) -> Bool {
        let parts = h.split(separator: ".", omittingEmptySubsequences: false)
        guard parts.count == 4 else { return false }
        var octets: [Int] = []
        for p in parts {
            guard !p.isEmpty && p.count <= 3 && p.allSatisfy({ $0 >= "0" && $0 <= "9" }),
                  let v = Int(p), v >= 0 && v <= 255 else {
                return false
            }
            octets.append(v)
        }
        let (a, b, c, d) = (octets[0], octets[1], octets[2], octets[3])
        return a == 10 || (a == 192 && b == 168) || (a == 172 && b >= 16 && b <= 31) || (a == 127 && b == 0 && c == 0 && d == 1)
    }

    // Present weather over the area and the dust in its air (the place to one decimal), only while it is switched on; no answer is not an error.
    private func askWeather(lat: Double, lng: Double) {
        guard abs(lat) <= 90, abs(lng) <= 180, !weatherBusy else { return }
        let place = String(format: "latitude=%.1f&longitude=%.1f", locale: Locale(identifier: "en_US_POSIX"), lat, lng)
        guard let url = URL(string: "https://api.open-meteo.com/v1/forecast?\(place)&current=weather_code,precipitation,cloud_cover,wind_speed_10m,wind_direction_10m,temperature_2m,snow_depth&hourly=precipitation,snowfall,temperature_2m&past_hours=6&forecast_hours=1&timeformat=unixtime") else { return }
        weatherBusy = true
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        request.setValue("Adhkar-iOS", forHTTPHeaderField: "User-Agent")
        URLSession(configuration: .ephemeral).dataTask(with: request) { [weak self] data, response, _ in
            guard (response as? HTTPURLResponse)?.statusCode == 200, let data = data, data.count < 16384,
                  let sky = String(data: data, encoding: .utf8) else {
                DispatchQueue.main.async { self?.weatherBusy = false }
                return
            }
            self?.askDust(place) { air in
                self?.weatherBusy = false
                self?.host?.evalJS("window.__native&&__native.onWeather&&__native.onWeather(\(AudioManager.jsQuote(BridgeHandler.join(sky, air))))")
            }
        }.resume()
    }
    private func askDust(_ place: String, _ done: @escaping (String?) -> Void) {
        guard let url = URL(string: "https://air-quality-api.open-meteo.com/v1/air-quality?\(place)&current=dust&timeformat=unixtime") else {
            DispatchQueue.main.async { done(nil) }
            return
        }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        request.setValue("Adhkar-iOS", forHTTPHeaderField: "User-Agent")
        URLSession(configuration: .ephemeral).dataTask(with: request) { data, response, _ in
            var air: String?
            if (response as? HTTPURLResponse)?.statusCode == 200, let data = data, data.count < 16384 { air = String(data: data, encoding: .utf8) }
            DispatchQueue.main.async { done(air) }
        }.resume()
    }
    // One answer of the two: the dust goes in under "air", and is left out when it is not known.
    private static func join(_ sky: String, _ air: String?) -> String {
        let s = sky.trimmingCharacters(in: .whitespacesAndNewlines), a = (air ?? "").trimmingCharacters(in: .whitespacesAndNewlines)
        return s.hasPrefix("{") && a.hasPrefix("{") && a.hasSuffix("}") ? "{\"air\":\(a)," + s.dropFirst() : s
    }
    private var weatherBusy = false

    private func triggerHaptic(_ kind: String) {
        DispatchQueue.main.async {
            switch kind {
            case "success":
                let gen = UINotificationFeedbackGenerator()
                gen.prepare()
                gen.notificationOccurred(.success)
            case "heavy":
                let gen = UIImpactFeedbackGenerator(style: .heavy)
                gen.prepare()
                gen.impactOccurred()
            case "click":
                let gen = UIImpactFeedbackGenerator(style: .medium)
                gen.prepare()
                gen.impactOccurred()
            default:
                let gen = UIImpactFeedbackGenerator(style: .light)
                gen.prepare()
                gen.impactOccurred()
            }
        }
    }

    private func parseArgs(_ json: String) -> [Any] {
        guard let data = json.data(using: .utf8),
              let arr = (try? JSONSerialization.jsonObject(with: data)) as? [Any] else {
            return []
        }
        return arr
    }

    private func encodeResult(_ value: Any) -> String? {
        let wrapper: [String: Any] = ["r": value]
        guard JSONSerialization.isValidJSONObject(wrapper),
              let data = try? JSONSerialization.data(withJSONObject: wrapper) else {
            return nil
        }
        return String(data: data, encoding: .utf8)
    }
}
