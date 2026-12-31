import ActivityKit
import SwiftUI
import WidgetKit

// MARK: - Shared Prayer Snapshot (reads App Group minimal snapshot + PrayerCalc.swift)

struct PrayerRow: Identifiable {
    let id: String
    let name: String
    let at: Date
    let isNext: Bool
    let prayed: Bool
}

struct PrayerEntry: TimelineEntry {
    let date: Date
    let ready: Bool
    let widgetsEnabled: Bool
    let trackPrayers: Bool
    let ar: Bool
    let nextKey: String
    let nextName: String
    let nextAt: Date?
    let place: String
    let rows: [PrayerRow]
    let progress: Double
}

struct PrayerProvider: TimelineProvider {
    func placeholder(in context: Context) -> PrayerEntry {
        let now = Date()
        return PrayerEntry(
            date: now,
            ready: true,
            widgetsEnabled: true,
            trackPrayers: true,
            ar: false,
            nextKey: "asr",
            nextName: "ʿAṣr",
            nextAt: now.addingTimeInterval(42 * 60),
            place: "Makkah",
            rows: [
                PrayerRow(id: "fajr", name: "Fajr", at: now.addingTimeInterval(-36000), isNext: false, prayed: true),
                PrayerRow(id: "dhuhr", name: "Dhuhr", at: now.addingTimeInterval(-10800), isNext: false, prayed: true),
                PrayerRow(id: "asr", name: "ʿAṣr", at: now.addingTimeInterval(2520), isNext: true, prayed: false),
                PrayerRow(id: "maghrib", name: "Maghrib", at: now.addingTimeInterval(12000), isNext: false, prayed: false),
                PrayerRow(id: "isha", name: "ʿIshāʾ", at: now.addingTimeInterval(17000), isNext: false, prayed: false)
            ],
            progress: 0.62
        )
    }

    func getSnapshot(in context: Context, completion: @escaping (PrayerEntry) -> Void) {
        completion(loadEntry(now: Date()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<PrayerEntry>) -> Void) {
        let now = Date()
        let horizon = now.addingTimeInterval(24 * 60 * 60)
        var entry = loadEntry(now: now)
        var entries = [entry]
        while let boundary = entry.nextAt, boundary > entry.date, boundary < horizon {
            entry = loadEntry(now: boundary.addingTimeInterval(0.001))
            entries.append(entry)
        }
        completion(Timeline(entries: entries, policy: .after(entry.ready ? horizon : now.addingTimeInterval(30 * 60))))
    }

    private func prayerLabel(_ k: String, ar: Bool) -> String {
        switch k {
        case "fajr": return ar ? "الفجر" : "Fajr"
        case "sunrise": return ar ? "الشروق" : "Sunrise"
        case "dhuhr": return ar ? "الظهر" : "Dhuhr"
        case "asr": return ar ? "العصر" : "ʿAṣr"
        case "maghrib": return ar ? "المغرب" : "Maghrib"
        default: return ar ? "العشاء" : "ʿIshāʾ"
        }
    }

    private func loadEntry(now: Date) -> PrayerEntry {
        let defaults = UserDefaults(suiteName: "group.com.adhkar.app") ?? .standard
        guard let raw = defaults.string(forKey: "adhkar.config"),
              let data = raw.data(using: .utf8),
              let cfg = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] else {
            return PrayerEntry(date: now, ready: false, widgetsEnabled: true, trackPrayers: true, ar: false, nextKey: "fajr", nextName: "Open Adhkār", nextAt: nil, place: "Set location", rows: [], progress: 0)
        }
        let ar = (cfg["lang"] as? String) == "ar"
        let widgetsOn = (cfg["widgets"] as? Bool) ?? true
        let trackOn = (cfg["trackPrayers"] as? Bool) ?? true
        if !widgetsOn {
            return PrayerEntry(date: now, ready: false, widgetsEnabled: false, trackPrayers: trackOn, ar: ar, nextKey: "fajr", nextName: ar ? "الأذكار" : "Adhkār", nextAt: nil, place: ar ? "الودجت متوقفة" : "Widgets paused", rows: [], progress: 0)
        }
        guard let loc = cfg["loc"] as? [String: Any],
              let lat = (loc["lat"] as? NSNumber)?.doubleValue,
              let lng = (loc["lng"] as? NSNumber)?.doubleValue else {
            return PrayerEntry(date: now, ready: false, widgetsEnabled: true, trackPrayers: trackOn, ar: ar, nextKey: "fajr", nextName: ar ? "افتح الأذكار" : "Open Adhkār", nextAt: nil, place: ar ? "اختر موقعك" : "Set location", rows: [], progress: 0)
        }
        var o = PrayerCalc.Opts()
        o.lat = lat
        o.lng = lng
        o.tz = (loc["tz"] as? String) ?? ""
        if let calc = cfg["calc"] as? [String: Any] {
            o.method = (calc["method"] as? String) ?? "mwl"
            o.asr = (calc["asr"] as? String) ?? "std"
            o.highLat = (calc["highLat"] as? String) ?? "angle"
            if let a = calc["adj"] as? [String: Any] {
                for (i, k) in PrayerCalc.order.enumerated() {
                    if let n = a[k] as? NSNumber { o.adj[i] = n.intValue }
                }
            }
        }
        o.hijriAdj = (cfg["hijriAdj"] as? NSNumber)?.intValue ?? 0
        if let off = cfg["offsets"] as? [String: Any] {
            if let ds = off["ds"] as? NSNumber { o.ds = ds.intValue }
            if let de = off["de"] as? NSNumber { o.de = de.intValue }
        }
        let nowMs = Int64(now.timeIntervalSince1970 * 1000.0)
        let d = PrayerCalc.dayAt(ms: nowMs, offset: 0, opts: o)
        let tm = PrayerCalc.dayAt(ms: nowMs, offset: 1, opts: o)
        let yd = PrayerCalc.dayAt(ms: nowMs, offset: -1, opts: o)
        var nk = "fajr"
        var nat = tm.fajr
        var prevAt = yd.isha
        for k in PrayerCalc.order {
            let t = d.get(k)
            if t > nowMs && nat == tm.fajr {
                nk = k
                nat = t
            }
            if t <= nowMs { prevAt = t }
        }
        if yd.isha > nowMs {
            nk = "isha"
            nat = yd.isha
            prevAt = yd.maghrib
        }
        let frac = max(0, min(1, Double(nowMs - prevAt) / max(1, Double(nat - prevAt))))
        let todayKey = PrayerCalc.key(d)
        let todayObj = cfg["today"] as? [String: Any]
        let savedKey = (todayObj?["key"] as? String) ?? ""
        let prayedMap = (savedKey == todayKey ? (todayObj?["prayed"] as? [String: Any]) : nil) ?? [:]
        let rows = PrayerCalc.prayers.map { k in
            PrayerRow(
                id: k,
                name: prayerLabel(k, ar: ar),
                at: Date(timeIntervalSince1970: Double(d.get(k)) / 1000.0),
                isNext: k == nk,
                prayed: prayedMap[k] != nil
            )
        }
        return PrayerEntry(
            date: now,
            ready: true,
            widgetsEnabled: true,
            trackPrayers: trackOn,
            ar: ar,
            nextKey: nk,
            nextName: prayerLabel(nk, ar: ar),
            nextAt: Date(timeIntervalSince1970: Double(nat) / 1000.0),
            place: (loc["name"] as? String) ?? "",
            rows: rows,
            progress: frac
        )
    }
}

// MARK: - Home Screen & Lock Screen Prayer Widget Views

struct PrayerWidgetView: View {
    @Environment(\.widgetFamily) var family
    let entry: PrayerEntry

    private let gold = Color(red: 0.945, green: 0.835, blue: 0.620)
    private let jade = Color(red: 0.498, green: 0.878, blue: 0.733)
    private let bg = Color(red: 0.043, green: 0.051, blue: 0.086)

    private var prayerSymbol: String {
        switch entry.nextKey {
        case "fajr", "isha": return "moon.stars.fill"
        case "sunrise", "dhuhr": return "sun.max.fill"
        case "asr": return "sun.min.fill"
        default: return "sunset.fill"
        }
    }

    @ViewBuilder
    private var coreContent: some View {
        switch family {
        case .accessoryCircular:
            ZStack {
                AccessoryWidgetBackground()
                if let nat = entry.nextAt {
                    Gauge(value: entry.progress) {
                        Image(systemName: prayerSymbol)
                            .font(.caption2)
                    } currentValueLabel: {
                        Text(nat, style: .timer)
                            .font(.caption2.monospacedDigit())
                    }
                    .gaugeStyle(.accessoryCircular)
                } else {
                    Image(systemName: "moon.stars.fill")
                }
            }

        case .accessoryInline:
            if let nat = entry.nextAt {
                Text("\(entry.nextName) · \(nat, style: .time)")
            } else {
                Text(entry.nextName)
            }

        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text(entry.nextName)
                    .font(.headline)
                    .widgetAccentable()
                if let nat = entry.nextAt {
                    Text(nat, style: .timer)
                        .font(.subheadline.monospacedDigit())
                        .foregroundStyle(.secondary)
                } else {
                    Text(entry.place)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            }

        case .systemMedium:
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text(entry.ar ? "الصلاة القادمة" : "NEXT PRAYER")
                        .font(.system(size: 9, weight: .bold))
                        .tracking(entry.ar ? 0 : 1.1)
                        .foregroundStyle(gold.opacity(0.88))
                    Spacer()
                    Text(entry.place)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(.white.opacity(0.65))
                        .lineLimit(1)
                }
                HStack(alignment: .firstTextBaseline) {
                    Text(entry.nextName)
                        .font(.system(size: 24, weight: .bold, design: .serif))
                        .foregroundStyle(.white)
                        .widgetAccentable()
                    Spacer()
                    if let nat = entry.nextAt {
                        HStack(spacing: 6) {
                            Text(nat, style: .time)
                                .font(.system(size: 15, weight: .bold))
                                .foregroundStyle(gold)
                                .widgetAccentable()
                            Text("·")
                                .foregroundStyle(.white.opacity(0.35))
                            Text(nat, style: .timer)
                                .font(.system(size: 13, weight: .semibold).monospacedDigit())
                                .foregroundStyle(.white.opacity(0.8))
                        }
                    }
                }
                Spacer(minLength: 2)
                if !entry.rows.isEmpty {
                    HStack(spacing: 6) {
                        ForEach(entry.rows) { r in
                            VStack(spacing: 3) {
                                Text(r.name)
                                    .font(.system(size: 9, weight: r.isNext ? .bold : .medium))
                                    .foregroundStyle(r.isNext ? gold : .white.opacity(0.6))
                                    .lineLimit(1)
                                Text(r.at, style: .time)
                                    .font(.system(size: 10, weight: r.isNext ? .bold : .regular).monospacedDigit())
                                    .foregroundStyle(r.isNext ? .white : .white.opacity(0.82))
                                    .minimumScaleFactor(0.75)
                                    .lineLimit(1)
                                if entry.trackPrayers {
                                    Circle()
                                        .fill(r.prayed ? jade : (r.isNext ? gold : .white.opacity(0.2)))
                                        .frame(width: 5, height: 5)
                                }
                            }
                            .frame(maxWidth: .infinity)
                        }
                    }
                }
            }
            .padding(4)

        default:
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text(entry.ar ? "القادمة" : "NEXT PRAYER")
                        .font(.system(size: 9, weight: .bold))
                        .tracking(entry.ar ? 0 : 1.1)
                        .foregroundStyle(gold.opacity(0.85))
                    Spacer()
                    Text(entry.place)
                        .font(.system(size: 10, weight: .semibold))
                        .foregroundStyle(.white.opacity(0.65))
                        .lineLimit(1)
                }
                Text(entry.nextName)
                    .font(.system(size: 22, weight: .bold, design: .serif))
                    .foregroundStyle(.white)
                    .widgetAccentable()
                if let nat = entry.nextAt {
                    HStack(alignment: .firstTextBaseline, spacing: 5) {
                        Text(nat, style: .time)
                            .font(.system(size: 14, weight: .bold))
                            .foregroundStyle(gold)
                            .widgetAccentable()
                        Text("·")
                            .foregroundStyle(.white.opacity(0.4))
                        Text(nat, style: .timer)
                            .font(.system(size: 12, weight: .semibold).monospacedDigit())
                            .foregroundStyle(.white.opacity(0.78))
                    }
                } else {
                    Text(entry.place)
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.7))
                }
                Spacer(minLength: 2)
                if entry.trackPrayers && !entry.rows.isEmpty {
                    HStack(spacing: 8) {
                        ForEach(entry.rows) { r in
                            Circle()
                                .fill(r.prayed ? jade : .white.opacity(0.22))
                                .frame(width: 7, height: 7)
                        }
                    }
                }
            }
            .padding(4)
        }
    }

    var body: some View {
        if #available(iOS 17.0, *) {
            coreContent
                .containerBackground(bg, for: .widget)
                .widgetURL(URL(string: "adhkar://route/salah"))
        } else {
            ZStack {
                if family == .systemSmall || family == .systemMedium { bg }
                coreContent.padding(family == .systemSmall || family == .systemMedium ? 10 : 0)
            }
            .widgetURL(URL(string: "adhkar://route/salah"))
        }
    }
}

private struct PrayerPillView: View {
    @Environment(\.widgetFamily) private var family
    @Environment(\.colorScheme) private var scheme
    let entry: PrayerEntry

    private var accessory: Bool { family == .accessoryRectangular }
    private var surface: Color {
        scheme == .dark ? Color(red: 0.075, green: 0.090, blue: 0.133)
            : Color(red: 0.988, green: 0.981, blue: 0.957)
    }
    private var accent: Color {
        scheme == .dark ? Color(red: 0.945, green: 0.835, blue: 0.620)
            : Color(red: 0.475, green: 0.333, blue: 0.122)
    }
    private var name: String {
        entry.nextKey == "sunrise" ? (entry.ar ? "ينتهي الفجر" : "Fajr ends") : entry.nextName
    }

    private var prayer: some View {
        Label {
            Text(name).font(.headline).lineLimit(1).minimumScaleFactor(0.8)
        } icon: {
            Image(systemName: "clock")
                .font(.caption.weight(.semibold))
                .foregroundStyle(accessory ? Color.primary : accent)
        }
        .widgetAccentable()
    }

    @ViewBuilder private var remaining: some View {
        if let end = entry.nextAt, end > entry.date {
            Text(timerInterval: entry.date...end, countsDown: true)
                .font(.subheadline.weight(.semibold).monospacedDigit())
                .lineLimit(1)
                .fixedSize(horizontal: true, vertical: false)
                .environment(\.layoutDirection, .leftToRight)
        }
    }

    private var content: some View {
        ViewThatFits(in: .horizontal) {
            HStack(spacing: 8) {
                prayer.fixedSize(horizontal: true, vertical: false)
                Spacer(minLength: 0)
                remaining
            }
            VStack(alignment: .leading, spacing: 4) {
                prayer
                remaining
            }
        }
        .padding(accessory ? 0 : 8)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .center)
        .environment(\.layoutDirection, entry.ar ? .rightToLeft : .leftToRight)
        .widgetURL(URL(string: "adhkar://route/" + (entry.widgetsEnabled ? "salah" : "settings/device")))
    }

    var body: some View {
        if #available(iOS 17.0, *) {
            content.containerBackground(accessory ? Color.clear : surface, for: .widget)
        } else {
            content.background(accessory ? Color.clear : surface)
        }
    }
}

struct AdhkarPrayerPillWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "AdhkarPrayerPillWidget", provider: PrayerProvider()) { entry in
            PrayerPillView(entry: entry)
        }
        .configurationDisplayName("1. Next Prayer")
        .description("The next prayer and a live countdown.")
        .supportedFamilies([.systemSmall, .accessoryRectangular])
    }
}

struct AdhkarPrayerWidget: Widget {
    let kind = "AdhkarPrayerWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: PrayerProvider()) { entry in
            PrayerWidgetView(entry: entry)
        }
        .configurationDisplayName("2. Prayer Timetable")
        .description("Next prayer countdown and daily prayer progress.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular, .accessoryRectangular, .accessoryInline])
    }
}

// MARK: - Dynamic Island & Lock Screen Live Activity (Iqāmah / Jumuʿah Last Hour / Ifṭār)

@available(iOS 16.2, *)
struct AdhkarLiveActivityWidget: Widget {
    private let gold = Color(red: 0.945, green: 0.835, blue: 0.620)

    private func iconName(for kind: String) -> String {
        switch kind {
        case "friday": return "sparkles"
        case "iftar": return "sunset.fill"
        default: return "moon.stars.fill"
        }
    }

    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PrayerCountdownAttributes.self) { context in
            let now = Date()
            let end = max(now, context.state.endAt)
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(context.state.title)
                        .font(.headline)
                        .foregroundStyle(.white)
                    Text(context.state.subtitle)
                        .font(.caption)
                        .foregroundStyle(.white.opacity(0.75))
                }
                Spacer()
                if end > now {
                    Text(timerInterval: now...end, countsDown: true)
                        .font(.title3.bold().monospacedDigit())
                        .foregroundStyle(gold)
                } else {
                    Text("Ended")
                        .font(.title3.bold())
                        .foregroundStyle(gold)
                }
            }
            .padding(14)
            .activityBackgroundTint(Color(red: 0.055, green: 0.067, blue: 0.114))
            .widgetURL(countdownURL(context.state.route))
        } dynamicIsland: { context in
            let now = Date()
            let end = max(now, context.state.endAt)
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(context.state.title)
                        .font(.subheadline.bold())
                        .foregroundStyle(gold)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    if end > now {
                        Text(timerInterval: now...end, countsDown: true)
                            .font(.subheadline.bold().monospacedDigit())
                            .foregroundStyle(.white)
                    } else {
                        Text("Ended")
                            .font(.subheadline.bold())
                            .foregroundStyle(gold)
                    }
                }
                DynamicIslandExpandedRegion(.bottom) {
                    Text(context.state.subtitle)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
            } compactLeading: {
                Image(systemName: iconName(for: context.attributes.kind))
                    .foregroundStyle(gold)
            } compactTrailing: {
                if end > now {
                    Text(timerInterval: now...end, countsDown: true)
                        .font(.caption2.monospacedDigit())
                        .foregroundStyle(.white)
                } else {
                    Text("Ended")
                        .font(.caption2.bold())
                        .foregroundStyle(gold)
                }
            } minimal: {
                Image(systemName: iconName(for: context.attributes.kind))
                    .foregroundStyle(gold)
            }
            .widgetURL(countdownURL(context.state.route))
        }
    }

    private func countdownURL(_ route: String?) -> URL? {
        URL(string: "adhkar://route/" + (route ?? "answered"))
    }
}

@main
struct AdhkarWidgetBundle: WidgetBundle {
    var body: some Widget {
        AdhkarPrayerPillWidget()
        AdhkarPrayerWidget()
        if #available(iOS 16.2, *) {
            AdhkarLiveActivityWidget()
        }
    }
}
