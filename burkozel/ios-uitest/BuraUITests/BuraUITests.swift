import XCTest

/// Plays Bura in the iOS Simulator the way a person does — real taps and a drag on
/// the screen — and saves screenshots along the way (to $SCREENS_DIR and the test report).
final class BuraUITests: XCTestCase {
    let app = XCUIApplication(bundleIdentifier: "uz.yuter.bura")

    private var outDir: URL {
        URL(fileURLWithPath: ProcessInfo.processInfo.environment["SCREENS_DIR"] ?? NSTemporaryDirectory())
    }

    override func setUp() {
        continueAfterFailure = true
    }

    private func shot(_ name: String) {
        let screen = XCUIScreen.main.screenshot()
        try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
        try? screen.pngRepresentation.write(to: outDir.appendingPathComponent("\(name).png"))
        let attachment = XCTAttachment(screenshot: screen)
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
        print("screenshot: \(name)")
    }

    /// A point on the screen as fractions of its width and height.
    private func at(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate {
        app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
    }

    private func labeled(_ text: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label ==[c] %@", text)).firstMatch
    }

    private func containing(_ text: String) -> XCUIElement {
        app.descendants(matching: .any).matching(NSPredicate(format: "label CONTAINS[c] %@", text)).firstMatch
    }

    /// Close whatever dialog may stand in the way (first-game note, redeal question, level up).
    private func clearDialogs() {
        let hint = containing("How to play")
        if hint.exists { hint.tap(); sleep(1) }
        if containing("Redeal?").exists {
            let no = labeled("No")
            if no.exists { no.tap(); sleep(1) }
        }
        if containing("Level up").exists {
            let ok = labeled("OK")
            if ok.exists { ok.tap(); sleep(1) }
        }
    }

    func testPlayAgainstTheComputerThenOpenOnline() throws {
        app.launch()

        // Menu
        let vsComputer = containing("VS COMPUTER")
        XCTAssertTrue(vsComputer.waitForExistence(timeout: 40), "the menu did not appear")
        sleep(2)
        shot("1-menu")

        // Create a game: 3 players, then Start
        vsComputer.tap()
        let start = labeled("Start")
        XCTAssertTrue(start.waitForExistence(timeout: 15), "the create-game screen did not appear")
        let three = labeled("3")
        if three.exists { three.tap() }
        sleep(1)
        shot("2-create-game")
        start.tap()
        sleep(2)
        shot("3-table-tap-to-start")

        // "Tap the screen…": the cards are dealt
        at(0.5, 0.45).tap()
        sleep(4)
        clearDialogs()
        sleep(1)
        shot("4-cards-dealt")

        // Play: tap cards in the hand, then tap the middle of the table to play them.
        // (When it is not our turn the taps do nothing; the computer players move by themselves.)
        let handXs: [CGFloat] = [0.3, 0.42, 0.55, 0.68, 0.36, 0.62]
        for i in 0..<16 {
            clearDialogs()
            at(handXs[i % handXs.count], 0.93).tap()
            usleep(400_000)
            if i == 2 { shot("5-card-picked") }
            at(0.5, 0.42).tap()
            sleep(2)
            if i == 3 {
                // and once the other way: drag a card up onto the table
                at(0.45, 0.93).press(forDuration: 0.15, thenDragTo: at(0.5, 0.45))
                sleep(2)
            }
            if i == 6 { shot("6-playing") }
        }
        shot("7-playing-later")

        // Leave the table (menu button, top right) and open the online lobby
        let menu = labeled("Menu")
        if menu.exists { menu.tap() } else { at(0.92, 0.1).tap() }
        let yes = labeled("Yes")
        XCTAssertTrue(yes.waitForExistence(timeout: 10), "the leave-the-game dialog did not appear")
        yes.tap()
        let online = containing("ONLINE")
        XCTAssertTrue(online.waitForExistence(timeout: 15), "the menu did not come back")
        online.tap()
        let quick = containing("Quick game")
        XCTAssertTrue(quick.waitForExistence(timeout: 40), "the online lobby did not connect")
        sleep(2)
        shot("8-online-lobby")

        XCTAssertEqual(app.state, .runningForeground, "Bura is not running")
    }
}
