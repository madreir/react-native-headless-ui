import XCTest

// Check the installed app's native layout, gestures and recycled input views.
@MainActor
final class Gestures: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "dev.headlessui.demo")

    private func open(_ id: String) {
        continueAfterFailure = false
        // XCTest attaches its accessibility session on launch. A URL sent
        // to an already running demo can bypass that launch entirely.
        app.terminate()
        app.open(URL(string: "headless-ui-demo://component/" + id)!)
        XCTAssertTrue(element("title-" + id).waitForExistence(timeout: 10))
    }

    private func element(_ key: String) -> XCUIElement {
        app.descendants(matching: .any)[key].firstMatch
    }

    private func point(_ view: XCUIElement, _ x: CGFloat) -> XCUICoordinate {
        view.coordinate(withNormalizedOffset: CGVector(dx: x, dy: 0.5))
    }

    func testDrawerSwipe() { checkDrawer("drawer") }
    func testReanimatedDrawerSwipe() { checkDrawer("reanimated/drawer") }

    private func checkDrawer(_ id: String) {
        open(id)
        let trigger = element("trigger")
        let close = element("Close drawer")
        // Include image, list items and empty space. The native modal and
        // the panel's own buttons participate in touch negotiation.
        let heights: [CGFloat] = [0.22, 0.82, 0.12, 0.52, 0.30, 0.90]
        for (index, y) in heights.enumerated() {
            trigger.tap()
            XCTAssertTrue(close.waitForExistence(timeout: 5))
            let start = app.coordinate(withNormalizedOffset: CGVector(dx: 0.65, dy: y))
            let end = app.coordinate(withNormalizedOffset: CGVector(dx: 0.08, dy: y))
            if index == 0 {
                let below = app.coordinate(withNormalizedOffset: CGVector(dx: 0.64, dy: 0.5))
                start.press(forDuration: 0.15, thenDragTo: below)
                XCTAssertTrue(close.isHittable)
            }
            if index < 4 {
                start.press(forDuration: 0.15, thenDragTo: end)
            } else {
                start.press(forDuration: 0.05, thenDragTo: end, withVelocity: .fast, thenHoldForDuration: 0.1)
            }
            let gone = XCTNSPredicateExpectation(predicate: NSPredicate(format: "exists == false"), object: close)
            XCTAssertEqual(XCTWaiter.wait(for: [gone], timeout: 5), .completed, "Swipe at \(y)")
            XCTAssertTrue(element("Guide · Kyoto").exists)
            print("Drawer closed at height \(y)")
        }

        trigger.tap()
        XCTAssertTrue(close.waitForExistence(timeout: 5))
        element("Osaka").tap()
        XCTAssertTrue(element("Guide · Osaka").waitForExistence(timeout: 5))
    }

    func testInputRecycling() {
        open("search-field")
        let fields = app.descendants(matching: .any)
            .matching(NSPredicate(format: "label == %@", "Find a station"))
        let search = fields.firstMatch
        XCTAssertTrue(search.waitForExistence(timeout: 5))
        XCTAssertFalse(search.frame.isEmpty)
        let before = search.screenshot().image

        // Keep the process alive so Fabric can reuse the same native input.
        // Compare only the idle field, without a device-specific reference image.
        for id in ["masked-input", "search-field"] {
            app.open(URL(string: "headless-ui-demo://component/" + id)!)
            XCTAssertTrue(element("title-" + id).waitForExistence(timeout: 10))
        }
        let after = fields.firstMatch.screenshot().image
        let expected = before.pngData()
        XCTAssertNotNil(expected)
        if expected != after.pngData() {
            for (name, image) in [("Before", before), ("After", after)] {
                let capture = XCTAttachment(image: image)
                capture.name = name
                add(capture)
            }
            XCTFail("Opening the masked input changed the search field's appearance")
        }
    }

    func testPinch() {
        open("zoom-view")
        let photo = element("zoom")
        let reset = app.buttons.matching(NSPredicate(format: "label BEGINSWITH 'Reset zoom,'")).firstMatch
        XCTAssertEqual(reset.label, "Reset zoom, 100%")
        photo.pinch(withScale: 2.5, velocity: 1.6)
        let large = reset.label
        let zoom = Int(large.filter { $0.isNumber }) ?? 0
        XCTAssertGreaterThan(zoom, 100)
        XCTAssertLessThanOrEqual(zoom, 400)
        photo.pinch(withScale: 0.4, velocity: -1.6)
        let small = Int(reset.label.filter { $0.isNumber }) ?? 0
        print("Pinch 100% → \(zoom)% → \(small)%")
        XCTAssertLessThan(small, zoom)
        XCTAssertGreaterThanOrEqual(small, 100)
        reset.tap()
        XCTAssertEqual(reset.label, "Reset zoom, 100%")
    }

    func testReorder() {
        open("reorderable-list")
        let cities = ["Tokyo", "Kyoto", "Hakone", "Osaka"]
        func order() -> [String] {
            cities.map { ($0, element($0).frame.midY) }.sorted { $0.1 < $1.1 }.map { $0.0 }
        }
        func move(_ from: String, _ to: String) {
            point(element(from), 0.8).press(forDuration: 0.6, thenDragTo: point(element(to), 0.8))
        }
        XCTAssertEqual(order(), cities)
        move("Tokyo", "Hakone")
        XCTAssertEqual(order(), ["Kyoto", "Hakone", "Tokyo", "Osaka"])
        move("Tokyo", "Kyoto")
        XCTAssertEqual(order(), cities)
    }

    func testSlider() {
        open("range-slider")
        let track = element("budget")
        func check(_ low: Int, _ high: Int) {
            XCTAssertTrue(element("$\(low) – $\(high)").waitForExistence(timeout: 5))
            let frame = track.frame
            XCTAssertGreaterThan(frame.width, 0)
            for (name, price) in [("Minimum price", low), ("Maximum price", high)] {
                let thumb = element(name).frame
                XCTAssertGreaterThanOrEqual(thumb.width, 43.9)
                XCTAssertGreaterThanOrEqual(thumb.height, 43.9)
                let offset = (thumb.midX - frame.minX) / frame.width
                print("\(name) \(price), offset \(offset)")
                XCTAssertEqual(offset, CGFloat(price) / 500, accuracy: 0.025, name)
            }
        }
        check(100, 350)
        point(track, 0.2).press(forDuration: 0.25, thenDragTo: point(track, 0.85))
        check(300, 350)
        point(track, 0.7).press(forDuration: 0.25, thenDragTo: point(track, 0.9))
        check(300, 450)
    }
}
