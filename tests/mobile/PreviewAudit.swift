import XCTest

// Start from a cold launch for each route. In presented mode wait for a
// control inside the opened surface before auditing its accessibility tree.
@MainActor
final class PreviewAudit: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "dev.headlessui.demo")
    private let panels: [String: (trigger: String, content: String)] = [
        "dialog": ("trigger", "close-dialog"),
        "alert-dialog": ("trigger", "confirm"),
        "menu": ("trigger", "Rating"),
        "popover": ("trigger", "Got it"),
        "tooltip": ("trigger", "Includes one carry-on bag"),
        "drawer": ("trigger", "Close drawer"),
        "reanimated/drawer": ("trigger", "Close drawer"),
        "select": ("select-city", "Kyoto"),
        "action-sheet": ("trigger", "Duplicate"),
        "bottom-sheet": ("trigger", "Arrival station"),
        "image-viewer": ("trigger", "Close gallery"),
        "date-picker": ("pick-day", "Apply"),
        "data-table": ("all-tickets", "Close tickets"),
        "infinite-list": ("trigger", "Close guides"),
        "trip": ("trip-dates", "apply-range"),
        "toast": ("trigger", "Map downloaded"),
    ]

    private func openPanel(_ id: String) throws {
        let panel = try XCTUnwrap(panels[id], "Missing presentation steps for " + id)
        let elements = app.descendants(matching: .any)
        let target = elements[panel.trigger].firstMatch
        guard target.waitForExistence(timeout: 10) else {
            XCTFail("Missing trigger for " + id)
            return
        }
        if id == "tooltip" {
            target.press(forDuration: 0.8)
        } else {
            target.tap()
        }
        let visible = elements.matching(
            NSPredicate(format: "identifier == %@ OR label CONTAINS[c] %@", panel.content, panel.content)
        ).firstMatch
        XCTAssertTrue(visible.waitForExistence(timeout: 5), "Missing presented content for " + id)
    }

    func testPreviews() throws {
        for id in (screens.isEmpty ? panels.keys.sorted() : screens) {
            try XCTContext.runActivity(named: id) { _ in
                app.terminate()
                let route = ["catalog", "trip"].contains(id) ? id : "component/" + id
                app.open(URL(string: "headless-ui-demo://" + route)!)
                if presented {
                    try openPanel(id)
                } else {
                    let title = ["catalog": "catalog-search", "trip": "trip-dates"][id] ?? "title-" + id
                    let marker = app.descendants(matching: .any)[title].firstMatch
                    guard marker.waitForExistence(timeout: 10) else {
                        XCTFail("Could not open " + id)
                        return
                    }
                }
                try app.performAccessibilityAudit(for: [
                    .contrast, .hitRegion, .sufficientElementDescription, .textClipped, .trait
                ])
            }
        }
    }
}
