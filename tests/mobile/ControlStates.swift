import XCTest

// Compare native accessibility values with sibling controls in known states.
// The system can localize the checked, mixed and expanded descriptions.
@MainActor
final class ControlStates: XCTestCase {
    private let app = XCUIApplication(bundleIdentifier: "dev.headlessui.demo")

    private func open(_ id: String) {
        continueAfterFailure = false
        app.terminate()
        app.open(URL(string: "headless-ui-demo://component/" + id)!)
        XCTAssertTrue(element("title-" + id).waitForExistence(timeout: 10))
    }

    private func element(_ key: String) -> XCUIElement {
        app.descendants(matching: .any)[key].firstMatch
    }

    private func value(_ control: XCUIElement) throws -> String {
        let state = try XCTUnwrap(control.value as? String)
        XCTAssertFalse(state.isEmpty)
        return state
    }

    func testCheckbox() throws {
        open("checkbox")
        let all = element("select-all")
        let passport = element("Passport")
        let charger = element("Charger")
        let checked = try value(passport)
        let unchecked = try value(charger)
        let mixed = try value(all)
        XCTAssertEqual(Set([checked, unchecked, mixed]).count, 3)
        all.tap()
        XCTAssertEqual(try value(all), checked)
        XCTAssertEqual(try value(charger), checked)
        passport.tap()
        XCTAssertEqual(try value(all), mixed)
        XCTAssertEqual(try value(passport), unchecked)
        all.tap()
        all.tap()
        XCTAssertEqual(try value(all), unchecked)
        XCTAssertEqual(try value(charger), unchecked)
    }

    func testSwitch() throws {
        open("switch")
        let train = app.switches["train-switch"]
        let weather = app.switches["Weather alerts"]
        XCTAssertEqual(train.label, "Train reminders")
        XCTAssertEqual(try value(train), "1")
        XCTAssertEqual(try value(weather), "0")
        train.tap()
        XCTAssertEqual(try value(train), "0")
        weather.tap()
        XCTAssertEqual(try value(weather), "1")
        XCTAssertEqual(try value(train), "0")
    }

    func testRadioGroup() throws {
        open("radio-group")
        let reserved = element("Reserved, $36")
        let standard = element("Standard, $24")
        let soldOut = element("First class, Sold out")
        let checked = try value(reserved)
        let unchecked = try value(standard)
        XCTAssertNotEqual(checked, unchecked)
        XCTAssertFalse(soldOut.isEnabled)
        standard.tap()
        XCTAssertEqual(try value(standard), checked)
        XCTAssertEqual(try value(reserved), unchecked)
        XCTAssertEqual(try value(soldOut), unchecked)
        XCTAssertFalse(soldOut.isEnabled)
    }

    func testTabs() {
        open("tabs")
        let morning = element("Morning")
        let noon = element("Noon")
        XCTAssertTrue(morning.isSelected)
        XCTAssertFalse(noon.isSelected)
        noon.tap()
        XCTAssertTrue(noon.isSelected)
        XCTAssertFalse(morning.isSelected)
        XCTAssertTrue(element("Visit the open-air museum").exists)
        XCTAssertFalse(element("Walk along the lake").exists)
    }

    func testAccordion() throws {
        open("accordion")
        let first = app.buttons["question-0"]
        let second = app.buttons["question-1"]
        let expanded = try value(first)
        let collapsed = second.value as? String
        XCTAssertNotEqual(expanded, collapsed)
        second.tap()
        XCTAssertEqual(try value(second), expanded)
        XCTAssertEqual(first.value as? String, collapsed)
        XCTAssertTrue(element("Choose a new arrival date in the trip planner.").exists)
    }

    func testToggleLimit() throws {
        open("toggle-group")
        let nature = app.buttons["Nature"]
        let food = app.buttons["Food"]
        let design = app.buttons["Design"]
        let checked = try value(nature)
        let unchecked = try value(food)
        XCTAssertNotEqual(checked, unchecked)
        XCTAssertTrue(design.isEnabled)
        food.tap()
        XCTAssertEqual(try value(food), checked)
        XCTAssertFalse(design.isEnabled)
        XCTAssertTrue(nature.isEnabled)
        food.tap()
        XCTAssertTrue(design.isEnabled)
        XCTAssertEqual(try value(food), unchecked)
    }
}
