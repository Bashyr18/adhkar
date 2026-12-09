import Foundation
#if canImport(ActivityKit)
import ActivityKit
#endif

enum LiveActivityManager {
    #if canImport(ActivityKit)
    @MainActor private static var updateTask: Task<Void, Never>?
    #endif

    static func handle(json: String) {
        #if canImport(ActivityKit)
        guard #available(iOS 16.2, *),
              let data = json.data(using: .utf8),
              let obj = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else { return }
        let kind = obj["kind"] as? String
        let title = obj["title"] as? String
        let route = obj["route"] as? String
        let subtitle = obj["subtitle"] as? String ?? ""
        let end = Store.number(obj["endAt"]).map { Date(timeIntervalSince1970: $0 / 1000) }
        let stop = (obj["action"] as? String) == "end"

        Task { @MainActor in
            updateTask?.cancel()
            updateTask = Task { @MainActor in
                let activities = Activity<PrayerCountdownAttributes>.activities
                guard !stop, ActivityAuthorizationInfo().areActivitiesEnabled,
                      let kind, ["third", "friday", "iqamah"].contains(kind), let title,
                      let route, route.range(of: "^answered/" + kind + ":[0-9]{1,15}$", options: .regularExpression) != nil,
                      let end, end.timeIntervalSinceNow > 0, end.timeIntervalSinceNow <= 8 * 3600 else {
                    for activity in activities {
                        if Task.isCancelled { return }
                        await activity.end(nil, dismissalPolicy: .immediate)
                    }
                    return
                }

                let existing = activities.first { $0.attributes.kind == kind }
                for activity in activities where activity.id != existing?.id {
                    if Task.isCancelled { return }
                    await activity.end(nil, dismissalPolicy: .immediate)
                }
                guard !Task.isCancelled, end > Date() else { return }
                let state = PrayerCountdownAttributes.ContentState(title: title, subtitle: subtitle, endAt: end, route: route)
                let content = ActivityContent(state: state, staleDate: end)
                let activity: Activity<PrayerCountdownAttributes>?
                if let existing {
                    await existing.update(content)
                    activity = existing
                } else {
                    activity = try? Activity<PrayerCountdownAttributes>.request(attributes: PrayerCountdownAttributes(kind: kind), content: content, pushType: nil)
                }
                let wait = max(0, end.timeIntervalSinceNow)
                do { try await Task.sleep(nanoseconds: UInt64(wait * 1_000_000_000)) }
                catch { return }
                guard !Task.isCancelled else { return }
                await activity?.end(nil, dismissalPolicy: .immediate)
            }
        }
        #endif
    }
}
