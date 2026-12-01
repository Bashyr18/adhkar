import Foundation
#if canImport(ActivityKit)
import ActivityKit
#endif

/// Manages foreground Dynamic Island & Lock Screen Live Activities for active Iqāmah, Friday Last Hour, and Ifṭār countdowns.
enum LiveActivityManager {
    static func handle(json: String) {
        #if canImport(ActivityKit)
        guard #available(iOS 16.2, *) else { return }
        guard let data = json.data(using: .utf8),
              let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
            return
        }
        let action = (obj["action"] as? String) ?? "start"
        if action == "end" {
            Task {
                for a in Activity<PrayerCountdownAttributes>.activities {
                    await a.end(nil, dismissalPolicy: .immediate)
                }
            }
            return
        }
        guard ActivityAuthorizationInfo().areActivitiesEnabled,
              let kind = obj["kind"] as? String,
              let title = obj["title"] as? String,
              let endMs = Store.number(obj["endAt"]) else {
            return
        }
        let endDate = Date(timeIntervalSince1970: endMs / 1000.0)
        guard endDate > Date() else { return }
        let subtitle = (obj["subtitle"] as? String) ?? ""
        let state = PrayerCountdownAttributes.ContentState(title: title, subtitle: subtitle, endAt: endDate)
        let content = ActivityContent(state: state, staleDate: endDate)
        Task {
            let target: Activity<PrayerCountdownAttributes>?
            if let existing = Activity<PrayerCountdownAttributes>.activities.first(where: { $0.attributes.kind == kind }) {
                await existing.update(content)
                target = existing
            } else {
                let attrs = PrayerCountdownAttributes(kind: kind)
                target = try? Activity<PrayerCountdownAttributes>.request(attributes: attrs, content: content, pushType: nil)
            }
            if let act = target {
                let waitSec = max(1.0, endDate.timeIntervalSinceNow + 1.0)
                if waitSec <= 3600.0 {
                    try? await Task.sleep(nanoseconds: UInt64(waitSec * 1_000_000_000))
                    if Date() >= endDate {
                        await act.end(nil, dismissalPolicy: .immediate)
                    }
                }
            }
        }
        #endif
    }
}
