// Reference only. Requires an ActivityKit-enabled host and WidgetKit extension.
// Share ScoreAttributes between targets. Do not send arbitrary fixture or profile data.
import ActivityKit
import SwiftUI
import WidgetKit

@available(iOS 16.2, *)
struct ScoreAttributes: ActivityAttributes {
    let fixture: UUID
    struct ContentState: Codable, Hashable {
        let first, second, score: String
        let revision, deadline: Int
        let official: Bool
        var firstCode: String { String(first.prefix(3)).uppercased() }
        var secondCode: String { String(second.prefix(3)).uppercased() }
        var status: String { official ? "Official" : "Live · provisional" }
        var expiry: Date { Date(timeIntervalSince1970: TimeInterval(deadline)) }
    }
    var url: URL? { URL(string: "seventhreehub://match/\(fixture.uuidString.lowercased())") }
}

#if SCORE_WIDGET
@available(iOSApplicationExtension 16.2, *)
struct ScoreWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: ScoreAttributes.self) { c in
            VStack(spacing: 6) {
                Text(c.isStale ? "Update expired" : c.state.status)
                    .font(.caption).foregroundStyle(.orange)
                if !c.isStale {
                    HStack {
                        Text(c.state.firstCode).bold().accessibilityLabel(Text(c.state.first))
                        Spacer()
                        Text(c.state.score).font(.largeTitle.bold().monospacedDigit())
                        Spacer()
                        Text(c.state.secondCode).bold().accessibilityLabel(Text(c.state.second))
                    }
                    Text(c.state.first + "  ·  " + c.state.second).font(.caption)
                }
            }.padding().widgetURL(c.attributes.url)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Text(c.isStale ? "" : c.state.first) }
                DynamicIslandExpandedRegion(.trailing) { Text(c.isStale ? "" : c.state.second) }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack {
                        if !c.isStale { Text(c.state.score).font(.title.bold().monospacedDigit()) }
                        Text(c.isStale ? "Update expired" : c.state.status).font(.caption)
                    }
                }
            } compactLeading: {
                Text(c.isStale ? "—" : c.state.official ? "FT" : "Live")
            } compactTrailing: {
                Text(c.isStale ? "—" : c.state.score).monospacedDigit()
            } minimal: {
                Text(c.isStale ? "—" : c.state.official ? "FT" : "CS")
            }.widgetURL(c.attributes.url).keylineTint(.orange)
        }
    }
}
#else
@available(iOS 16.2, *)
@MainActor
final class ScoreSession {
    private var activity: Activity<ScoreAttributes>?
    // Caller serialises events, rechecks access and validates the portable contract.
    // Use a new instance for each explicit start. Retired instances reject late callbacks.
    private var retired = false
    func start(_ id: UUID, _ value: ScoreAttributes.ContentState) throws {
        guard !retired, activity == nil, ActivityAuthorizationInfo().areActivitiesEnabled,
              !value.official, value.expiry > Date() else { return }
        activity = try Activity.request(attributes: ScoreAttributes(fixture: id),
            content: ActivityContent(state: value, staleDate: value.expiry), pushType: nil)
    }
    func update(_ id: UUID, _ value: ScoreAttributes.ContentState) async {
        guard let current = activity, current.attributes.fixture == id,
              !retired else { return }
        let previous = current.content.state
        guard value.revision >= previous.revision else { return }
        guard value.expiry > Date(), previous.expiry > Date(),
              previous.first == value.first, previous.second == value.second,
              value.revision != previous.revision ||
              (previous.score == value.score && previous.official == value.official)
        else { await stop(); return }
        if previous == value { return }
        let content = ActivityContent(state: value, staleDate: value.expiry)
        if value.official {
            retired = true
            activity = nil
            await current.end(content, dismissalPolicy: .after(value.expiry))
        } else {
            await current.update(content)
        }
    }
    func stop() async {
        retired = true
        let previous = activity
        activity = nil
        await previous?.end(nil, dismissalPolicy: .immediate)
    }
}
#endif
