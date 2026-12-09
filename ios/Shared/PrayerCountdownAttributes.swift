import Foundation
#if canImport(ActivityKit)
import ActivityKit

@available(iOS 16.2, *)
struct PrayerCountdownAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var title: String
        var subtitle: String
        var endAt: Date
        var route: String?
    }
    var kind: String // "iqamah" | "friday" | "iftar"
}
#endif
