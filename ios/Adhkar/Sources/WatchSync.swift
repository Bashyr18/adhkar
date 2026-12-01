import Foundation
#if canImport(WatchConnectivity)
import WatchConnectivity
#endif

/// Bridges minimal synced prayer snapshot and wrist check-offs between Adhkār on iPhone and AdhkārWatch on Apple Watch.
final class WatchSync: NSObject {
    static let shared = WatchSync()
    private let lock = NSLock()
    private var pendingConfig: String?

    private override init() {
        super.init()
        #if canImport(WatchConnectivity) && os(iOS)
        if WCSession.isSupported() {
            let s = WCSession.default
            s.delegate = self
            s.activate()
        }
        #endif
    }

    func pushConfig(_ json: String) {
        lock.withLock { pendingConfig = json }
        #if canImport(WatchConnectivity) && os(iOS)
        guard WCSession.isSupported() else { return }
        let s = WCSession.default
        guard s.activationState == .activated, s.isPaired, s.isWatchAppInstalled else { return }
        try? s.updateApplicationContext(["config": json, "at": Date().timeIntervalSince1970])
        #endif
    }
}

#if canImport(WatchConnectivity) && os(iOS)
extension WatchSync: WCSessionDelegate {
    func session(_ session: WCSession, activationDidCompleteWith activationState: WCSessionActivationState, error: Error?) {
        guard activationState == .activated else { return }
        if let json = lock.withLock({ pendingConfig }) {
            pushConfig(json)
        }
    }
    func sessionDidBecomeInactive(_ session: WCSession) {}
    func sessionDidDeactivate(_ session: WCSession) { session.activate() }

    func session(_ session: WCSession, didReceiveUserInfo userInfo: [String: Any] = [:]) {
        handleIncoming(userInfo)
    }

    func session(_ session: WCSession, didReceiveMessage message: [String: Any]) {
        handleIncoming(message)
    }

    private func handleIncoming(_ payload: [String: Any]) {
        if let kind = payload["kind"] as? String, kind == "prayed",
           let day = payload["day"] as? String,
           let prayer = payload["prayer"] as? String {
            let on = (payload["on"] as? Bool) ?? true
            Store.shared.recordPrayed(day: day, prayer: prayer, on: on)
        }
    }
}
#endif
