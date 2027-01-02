import AVFoundation
import Foundation
import MediaPlayer

/// Optional recited audio: downloads strictly from the two allowlisted recitation hosts (or copies bundled audio),
/// plays playlists via AVAudioPlayer with adjustable speed, and previews the Madinah adhān takbīr.
final class AudioManager: NSObject, AVAudioPlayerDelegate, URLSessionTaskDelegate {
    static let allowedHosts = [
        "https://www.hisnmuslim.com/audio/ar/",
        "https://everyayah.com/data/Alafasy_128kbps/",
        "https://everyayah.com/data/Husary_128kbps/",
        "https://everyayah.com/data/Minshawy_Murattal_128kbps/",
        "https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/",
        "https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/",
        "https://everyayah.com/data/Saood_ash-Shuraym_128kbps/",
        "https://everyayah.com/data/MaherAlMuaiqly128kbps/",
        "https://everyayah.com/data/Yasser_Ad-Dussary_128kbps/",
        "https://everyayah.com/data/Abu_Bakr_Ash-Shaatree_128kbps/",
        "https://everyayah.com/data/Hudhaify_128kbps/",
        "https://everyayah.com/data/Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net/",
        "https://everyayah.com/data/Nasser_Alqatami_128kbps/",
        "https://everyayah.com/data/Muhammad_Ayyoub_128kbps/",
        "https://everyayah.com/data/Abdullah_Basfar_192kbps/",
        "https://everyayah.com/data/Muhammad_Jibreel_128kbps/",
        "https://everyayah.com/data/Ghamadi_40kbps/",
        "https://everyayah.com/data/Hani_Rifai_192kbps/",
        "https://everyayah.com/data/Ali_Jaber_64kbps/",
        "https://everyayah.com/data/Abdullaah_3awwaad_Al-Juhaynee_128kbps/",
        "https://everyayah.com/data/Salah_Al_Budair_128kbps/",
        "https://everyayah.com/data/Muhsin_Al_Qasim_192kbps/",
        "https://everyayah.com/data/Salaah_AbdulRahman_Bukhatir_128kbps/",
        "https://everyayah.com/data/Fares_Abbad_64kbps/",
        "https://everyayah.com/data/Mohammad_al_Tablaway_128kbps/",
        "https://everyayah.com/data/Husary_Muallim_128kbps/",
        "https://everyayah.com/data/Husary_128kbps_Mujawwad/",
        "https://everyayah.com/data/Minshawy_Mujawwad_192kbps/",
        "https://everyayah.com/data/Abdul_Basit_Mujawwad_128kbps/"
    ]

    /// Reciters kept as whole sūrahs: only the verses asked for are fetched, as a part of the file ("…/002.mp3#from-to/size").
    static let wholeHosts = [
        "https://cdn.mp3quran.net/audio/abdulrasheed-sufi/r3/",
        "https://cdn.mp3quran.net/audio/muhammad-ayyub/r2/",
        "https://cdn.mp3quran.net/audio/raad-kurdi/r1/",
        "https://cdn.mp3quran.net/audio/bandar-baleela/r1/",
        "https://cdn.mp3quran.net/audio/khalid-jalil/r1/",
        "https://cdn.mp3quran.net/audio/idrees-abkar/r1/",
        "https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1/",
        "https://cdn.mp3quran.net/audio/mahmoud-banna/r1/",
        "https://cdn.mp3quran.net/audio/mustafa-ismail/r1/",
        "https://cdn.mp3quran.net/audio/ahmad-naina/r1/",
        "https://cdn.mp3quran.net/audio/abdullah-khayyat/r1/",
        "https://cdn.mp3quran.net/audio/muhammad-shareef/r1/",
        "https://cdn.mp3quran.net/audio/tawfeeq-sayegh/r1/"
    ]
    static let maxBytes: Int64 = 12 * 1024 * 1024

    private let store: Store
    private let sendJS: (String) -> Void
    private let downloadQueue = DispatchQueue(label: "com.adhkar.app.audio.dl", qos: .utility)
    private let cancelLock = NSLock()
    private var cancelled = false

    private var player: AVAudioPlayer?
    private var queue: [URL] = []
    private var cuts: [(from: Double, to: Double)] = []
    private var qi = 0
    private var rate: Float = 1.0
    private var progressTimer: Timer?

    private var previewPlayer: AVAudioPlayer?
    private var metaTitle: String = "Adhkār"
    private var metaSub: String = ""
    private var remoteBound = false
    private lazy var session: URLSession = {
        let cfg = URLSessionConfiguration.ephemeral
        cfg.timeoutIntervalForRequest = 15
        cfg.timeoutIntervalForResource = 30
        cfg.waitsForConnectivity = false
        return URLSession(configuration: cfg, delegate: self, delegateQueue: nil)
    }()

    init(store: Store = .shared, sendJS: @escaping (String) -> Void) {
        self.store = store
        self.sendJS = sendJS
        super.init()
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleAudioInterruption(_:)),
            name: AVAudioSession.interruptionNotification,
            object: nil
        )
        NotificationCenter.default.addObserver(
            self,
            selector: #selector(handleRouteChange(_:)),
            name: AVAudioSession.routeChangeNotification,
            object: nil
        )
    }

    deinit {
        NotificationCenter.default.removeObserver(self)
    }

    @objc private func handleAudioInterruption(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
              let type = AVAudioSession.InterruptionType(rawValue: raw) else {
            return
        }
        if type == .began {
            DispatchQueue.main.async { [weak self] in
                guard let self = self else { return }
                let wasPlaying = self.player?.isPlaying == true
                self.progressTimer?.invalidate()
                self.progressTimer = nil
                self.player?.pause()
                if wasPlaying {
                    self.updateNowPlaying(playing: false)
                    self.sendJS("__native.onAudioState&&__native.onAudioState('paused')")
                }
                let hadPreview = self.previewPlayer != nil
                self.stopPreview()
                if hadPreview {
                    self.sendJS("__native.onAdhanEnd&&__native.onAdhanEnd()")
                }
            }
        }
    }

    @objc private func handleRouteChange(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt,
              let reason = AVAudioSession.RouteChangeReason(rawValue: raw),
              reason == .oldDeviceUnavailable else {
            return
        }
        DispatchQueue.main.async { [weak self] in
            guard let self = self, self.player?.isPlaying == true else { return }
            self.progressTimer?.invalidate()
            self.progressTimer = nil
            self.player?.pause()
            self.updateNowPlaying(playing: false)
            self.sendJS("__native.onAudioState&&__native.onAudioState('paused')")
        }
    }

    // MARK: - Allowlist validation

    static func safeName(_ name: String) -> Bool {
        guard name.count >= 5 && name.count <= 28 && name.hasSuffix(".mp3") else { return false }
        let stem = name.dropLast(4)
        guard !stem.isEmpty && stem.count <= 24 else { return false }
        return stem.allSatisfy { ($0 >= "a" && $0 <= "z") || ($0 >= "0" && $0 <= "9") }
    }

    static func allowedURL(_ urlStr: String) -> Bool {
        for host in allowedHosts {
            if urlStr.hasPrefix(host) {
                let tail = String(urlStr.dropFirst(host.count))
                guard tail.hasSuffix(".mp3") else { return false }
                let digits = tail.dropLast(4)
                return !digits.isEmpty && digits.count <= 6 && digits.allSatisfy { $0 >= "0" && $0 <= "9" }
            }
        }
        return false
    }

    /// The address, the part of it, and the length the whole must still have.
    static func filePart(_ u: String) -> (url: String, range: String, size: String)? {
        guard let host = wholeHosts.first(where: { u.hasPrefix($0) }) else { return nil }
        let tail = String(u.dropFirst(host.count))
        guard tail.range(of: "^[0-9]{3}\\.mp3#[0-9]{1,9}-[0-9]{1,9}/[0-9]{1,9}$", options: .regularExpression) != nil else { return nil }
        let s = tail.split(separator: "#").map(String.init), p = s[1].split(separator: "/").map(String.init)
        return (host + s[0], p[0], p[1])
    }

    static func allowedAssetPath(_ path: String) -> Bool {
        guard path.hasPrefix("audio/") && path.hasSuffix(".mp3") else { return false }
        let stem = path.dropFirst(6).dropLast(4)
        guard !stem.isEmpty && stem.count <= 40 else { return false }
        return stem.allSatisfy { ($0 >= "a" && $0 <= "z") || ($0 >= "0" && $0 <= "9") || $0 == "-" }
    }

    // MARK: - Storage queries

    func have(namesJSON: String) -> String {
        guard let data = namesJSON.data(using: .utf8),
              let names = (try? JSONSerialization.jsonObject(with: data)) as? [String] else {
            return "[]"
        }
        let dir = store.audioDir
        let existing = names.filter { Self.safeName($0) && FileManager.default.fileExists(atPath: dir.appendingPathComponent($0).path) }
        guard let out = try? JSONSerialization.data(withJSONObject: existing),
              let str = String(data: out, encoding: .utf8) else {
            return "[]"
        }
        return str
    }

    func usage() -> Int64 {
        let dir = store.audioDir
        guard let files = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: [.fileSizeKey]) else {
            return 0
        }
        return files.reduce(Int64(0)) { sum, url in
            let size = (try? url.resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0
            return sum + Int64(size)
        }
    }

    func deleteAll() {
        let work = { [weak self] in
            guard let self = self else { return }
            self.stopInternal()
            let dir = self.store.audioDir
            guard let files = try? FileManager.default.contentsOfDirectory(at: dir, includingPropertiesForKeys: nil) else { return }
            for f in files {
                try? FileManager.default.removeItem(at: f)
            }
        }
        if Thread.isMainThread {
            work()
        } else {
            DispatchQueue.main.sync(execute: work)
        }
    }

    func cancelDownload() {
        cancelLock.withLock { cancelled = true }
    }

    private func isCancelled() -> Bool {
        cancelLock.withLock { cancelled }
    }

    // MARK: - Downloads

    func download(listJSON: String, tag: String) {
        cancelLock.withLock { cancelled = false }
        downloadQueue.async { [weak self] in
            guard let self = self else { return }
            guard let data = listJSON.data(using: .utf8),
                  let items = (try? JSONSerialization.jsonObject(with: data)) as? [[String: Any]] else {
                self.report(tag: tag, state: "error", done: 0, total: 0)
                return
            }
            let total = items.count
            var done = 0
            var failed = 0
            var state = "done"
            let dir = self.store.audioDir

            for item in items {
                if self.isCancelled() {
                    state = "cancelled"
                    break
                }
                let n = (item["n"] as? String) ?? ""
                let u = (item["u"] as? String) ?? ""
                let dst = dir.appendingPathComponent(n)
                var ok = false
                for _ in 0..<2 where !ok && !self.isCancelled() {
                    if u.hasPrefix("asset:") {
                        let rel = String(u.dropFirst(6))
                        guard Self.safeName(n), Self.allowedAssetPath(rel) else { break }
                        if FileManager.default.fileExists(atPath: dst.path) {
                            ok = true
                        } else {
                            ok = self.copyBundledAsset(relPath: rel, to: dst)
                        }
                    } else {
                        guard Self.safeName(n), Self.allowedURL(u) || Self.filePart(u) != nil else { break }
                        if FileManager.default.fileExists(atPath: dst.path) {
                            ok = true
                        } else {
                            ok = self.fetchRemote(urlStr: u, to: dst)
                        }
                    }
                }
                if ok { done += 1 } else { failed += 1 }
                self.report(tag: tag, state: "progress", done: done + failed, total: total)
            }

            if state == "done" && failed > 0 {
                state = done > 0 ? "partial" : "error"
            }
            self.report(tag: tag, state: state, done: done, total: total)
        }
    }

    private func copyBundledAsset(relPath: String, to dst: URL) -> Bool {
        guard let www = Bundle.main.url(forResource: "www", withExtension: nil) else { return false }
        let src = www.appendingPathComponent(relPath)
        let tmp = dst.appendingPathExtension("part")
        do {
            try? FileManager.default.removeItem(at: tmp)
            try FileManager.default.copyItem(at: src, to: tmp)
            if FileManager.default.fileExists(atPath: dst.path) {
                _ = try FileManager.default.replaceItemAt(dst, withItemAt: tmp)
            } else {
                try FileManager.default.moveItem(at: tmp, to: dst)
            }
            return true
        } catch {
            try? FileManager.default.removeItem(at: tmp)
            return false
        }
    }

    private func fetchRemote(urlStr: String, to dst: URL) -> Bool {
        let part = Self.filePart(urlStr)
        guard let url = URL(string: part?.url ?? urlStr) else { return false }
        var request = URLRequest(url: url)
        if let p = part { request.setValue("bytes=" + p.range, forHTTPHeaderField: "Range") }
        let sem = DispatchSemaphore(value: 0)
        var success = false
        let tmp = dst.appendingPathExtension("part")

        let task = session.dataTask(with: request) { [weak self] data, response, error in
            defer { sem.signal() }
            guard let self = self, !self.isCancelled(), error == nil,
                  let http = response as? HTTPURLResponse, http.statusCode == (part == nil ? 200 : 206),
                  let data = data, Int64(data.count) <= Self.maxBytes else {
                return
            }
            // Taken only when the recording is still the length its places were measured in.
            if let p = part, http.value(forHTTPHeaderField: "Content-Range") != "bytes \(p.range)/\(p.size)" { return }
            if let ct = http.value(forHTTPHeaderField: "Content-Type")?.lowercased(),
               !ct.hasPrefix("audio/") && !ct.hasPrefix("application/octet-stream") {
                return
            }
            do {
                try data.write(to: tmp, options: .atomic)
                if FileManager.default.fileExists(atPath: dst.path) {
                    _ = try FileManager.default.replaceItemAt(dst, withItemAt: tmp)
                } else {
                    try FileManager.default.moveItem(at: tmp, to: dst)
                }
                success = true
            } catch {
                try? FileManager.default.removeItem(at: tmp)
            }
        }
        task.resume()
        _ = sem.wait(timeout: .now() + 30)
        return success
    }

    // Refuse HTTP redirects so downloads never leave the two allowlisted hosts.
    func urlSession(
        _ session: URLSession,
        task: URLSessionTask,
        willPerformHTTPRedirection response: HTTPURLResponse,
        newRequest request: URLRequest,
        completionHandler: @escaping (URLRequest?) -> Void
    ) {
        completionHandler(nil)
    }

    private func report(tag: String, state: String, done: Int, total: Int) {
        let obj: [String: Any] = ["tag": tag, "state": state, "done": done, "total": total]
        guard let data = try? JSONSerialization.data(withJSONObject: obj),
              let str = String(data: data, encoding: .utf8) else { return }
        let quoted = Self.jsQuote(str)
        sendJS("__native.onAudio&&__native.onAudio(\(quoted))")
    }

    // MARK: - Playback

    /// "h1.mp3@6430-12800": only that part of the recording is the dhikr (web/js/audio.js), in thousandths of a second;
    /// 0 at the end is the end of the file.
    static func part(_ cue: String) -> (String, (from: Double, to: Double)) {
        let s = cue.split(separator: "@", maxSplits: 1).map(String.init)
        guard s.count == 2 else { return (cue, (0, 0)) }
        let t = s[1].split(separator: "-").compactMap { Double($0) }
        guard t.count == 2 else { return (s[0], (0, 0)) }
        return (s[0], (from: t[0] / 1000, to: t[1] / 1000))
    }

    func play(namesJSON: String, speed: Double) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.stopInternal()
            self.stopPreview()
            guard let data = namesJSON.data(using: .utf8),
                  let names = (try? JSONSerialization.jsonObject(with: data)) as? [String] else {
                return
            }
            let dir = self.store.audioDir
            self.queue = []
            self.cuts = []
            for cue in names {
                let (n, cut) = Self.part(cue)
                let u = dir.appendingPathComponent(n)
                guard Self.safeName(n), FileManager.default.fileExists(atPath: u.path) else { continue }
                self.queue.append(u)
                self.cuts.append(cut)
            }
            guard !self.queue.isEmpty else { return }
            self.rate = Float(max(0.5, min(2.0, speed)))
            self.qi = 0
            self.startCurrent()
        }
    }

    /// More to follow what is playing, without a pause between; when it has already ended the page is told so by onAudioEnd, and asks again.
    func more(namesJSON: String) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, self.player != nil else { return }
            let names = (namesJSON.data(using: .utf8).flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String]) ?? []
            for cue in names {
                let (n, cut) = Self.part(cue)
                let u = self.store.audioDir.appendingPathComponent(n)
                guard Self.safeName(n), FileManager.default.fileExists(atPath: u.path) else { return }
                self.queue.append(u)
                self.cuts.append(cut)
            }
        }
    }

    private func configureAudioSession() {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .spokenAudio, options: [])
        try? s.setActive(true)
    }

    private func startCurrent() {
        guard qi < queue.count else {
            stopInternal()
            sendJS("__native.onAudioEnd&&__native.onAudioEnd()")
            return
        }
        configureAudioSession()
        do {
            let p = try AVAudioPlayer(contentsOf: queue[qi])
            p.delegate = self
            p.enableRate = true
            p.rate = rate
            p.prepareToPlay()
            p.currentTime = cuts[qi].from
            p.play()
            player = p
            startTimer()
            updateNowPlaying(playing: true)
        } catch {
            stopInternal()
            sendJS("__native.onAudioError&&__native.onAudioError('Playback failed')")
        }
    }

    private func startTimer() {
        progressTimer?.invalidate()
        progressTimer = Timer.scheduledTimer(withTimeInterval: 0.1, repeats: true) { [weak self] _ in
            guard let self = self, let p = self.player else { return }
            let cut = self.cuts[self.qi]
            if cut.to > 0, p.currentTime >= cut.to {
                p.stop()
                self.audioPlayerDidFinishPlaying(p, successfully: true)
                return
            }
            let pos = Int(max(0, p.currentTime - cut.from) * 1000.0)
            let dur = Int(((cut.to > 0 ? cut.to : p.duration) - cut.from) * 1000.0)
            let playing = p.isPlaying ? "true" : "false"
            self.sendJS("__native.onAudioPos&&__native.onAudioPos(\(self.qi),\(self.queue.count),\(pos),\(dur),\(playing))")
        }
    }

    func pause() {
        DispatchQueue.main.async { [weak self] in
            self?.progressTimer?.invalidate()
            self?.progressTimer = nil
            self?.player?.pause()
            self?.updateNowPlaying(playing: false)
        }
    }

    func resume() {
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let p = self.player, !p.isPlaying else { return }
            self.configureAudioSession()
            p.rate = self.rate
            p.play()
            self.startTimer()
            self.updateNowPlaying(playing: true)
        }
    }

    func setMeta(title: String, sub: String) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.metaTitle = title.isEmpty ? "Adhkār" : title
            self.metaSub = sub
            if self.player != nil {
                self.updateNowPlaying(playing: self.player?.isPlaying ?? false)
            }
        }
    }

    private func bindRemoteCommands() {
        guard !remoteBound else { return }
        remoteBound = true
        let rc = MPRemoteCommandCenter.shared()
        rc.playCommand.isEnabled = true
        rc.pauseCommand.isEnabled = true
        rc.togglePlayPauseCommand.isEnabled = true
        rc.nextTrackCommand.isEnabled = true
        rc.previousTrackCommand.isEnabled = true
        rc.playCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            if let p = self.player, !p.isPlaying {
                self.resume()
                self.sendJS("__native.onAudioState&&__native.onAudioState('playing')")
            } else {
                self.sendJS("__native.onMediaCmd&&__native.onMediaCmd('play')")
            }
            return .success
        }
        rc.pauseCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            if let p = self.player, p.isPlaying {
                self.pause()
                self.sendJS("__native.onAudioState&&__native.onAudioState('paused')")
            } else {
                self.sendJS("__native.onMediaCmd&&__native.onMediaCmd('pause')")
            }
            return .success
        }
        rc.togglePlayPauseCommand.addTarget { [weak self] _ in
            guard let self = self else { return .commandFailed }
            if let p = self.player {
                if p.isPlaying {
                    self.pause()
                    self.sendJS("__native.onAudioState&&__native.onAudioState('paused')")
                } else {
                    self.resume()
                    self.sendJS("__native.onAudioState&&__native.onAudioState('playing')")
                }
            } else {
                self.sendJS("__native.onMediaCmd&&__native.onMediaCmd('toggle')")
            }
            return .success
        }
        rc.stopCommand.isEnabled = true
        rc.stopCommand.addTarget { [weak self] _ in
            self?.stop()
            self?.sendJS("__native.onMediaCmd&&__native.onMediaCmd('stop')")
            return .success
        }
        rc.nextTrackCommand.addTarget { [weak self] _ in
            self?.sendJS("__native.onMediaCmd&&__native.onMediaCmd('next')")
            return .success
        }
        rc.previousTrackCommand.addTarget { [weak self] _ in
            self?.sendJS("__native.onMediaCmd&&__native.onMediaCmd('prev')")
            return .success
        }
    }

    private func updateNowPlaying(playing: Bool) {
        bindRemoteCommands()
        var info: [String: Any] = [
            MPMediaItemPropertyTitle: metaTitle,
            MPMediaItemPropertyArtist: metaSub.isEmpty ? "Adhkār" : metaSub,
            MPNowPlayingInfoPropertyPlaybackRate: playing ? Double(rate) : 0.0
        ]
        if let p = player {
            info[MPMediaItemPropertyPlaybackDuration] = p.duration
            info[MPNowPlayingInfoPropertyElapsedPlaybackTime] = p.currentTime
        }
        MPNowPlayingInfoCenter.default().nowPlayingInfo = info
    }

    func setRate(_ r: Double) {
        DispatchQueue.main.async { [weak self] in
            guard let self = self else { return }
            self.rate = Float(max(0.5, min(2.0, r)))
            if let p = self.player {
                let wasPlaying = p.isPlaying
                p.rate = self.rate
                if !wasPlaying { p.pause() }
            }
        }
    }

    func stop() {
        DispatchQueue.main.async { [weak self] in
            self?.stopInternal()
        }
    }

    private func stopInternal() {
        progressTimer?.invalidate()
        progressTimer = nil
        player?.stop()
        player?.delegate = nil
        player = nil
        MPNowPlayingInfoCenter.default().nowPlayingInfo = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    // MARK: - Adhān preview

    func previewAdhan() -> Bool {
        if previewPlayer != nil {
            stopPreview()
            return false
        }
        guard let url = Bundle.main.url(forResource: "adhan_takbir", withExtension: "caf")
            ?? Bundle.main.url(forResource: "adhan_takbir", withExtension: "wav") else {
            return false
        }
        configureAudioSession()
        do {
            let p = try AVAudioPlayer(contentsOf: url)
            p.delegate = self
            p.prepareToPlay()
            p.play()
            previewPlayer = p
            return true
        } catch {
            stopPreview()
            return false
        }
    }

    func stopPreview() {
        previewPlayer?.stop()
        previewPlayer?.delegate = nil
        previewPlayer = nil
    }

    // MARK: - AVAudioPlayerDelegate

    func audioPlayerDidFinishPlaying(_ player: AVAudioPlayer, successfully flag: Bool) {
        if player === previewPlayer {
            stopPreview()
            sendJS("__native.onAdhanEnd&&__native.onAdhanEnd()")
            return
        }
        if player === self.player {
            self.player = nil
            qi += 1
            if qi < queue.count {
                startCurrent()
            } else {
                stopInternal()
                sendJS("__native.onAudioEnd&&__native.onAudioEnd()")
            }
        }
    }

    static func jsQuote(_ s: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [s]),
              let arr = String(data: data, encoding: .utf8),
              arr.count >= 2 else {
            return "\"\""
        }
        return String(arr.dropFirst().dropLast())
    }
}
