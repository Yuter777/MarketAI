import SwiftUI

/// Empty app the UI test bundle needs as its host; the test itself drives Bura (uz.yuter.bura).
@main
struct HostApp: App {
    var body: some Scene {
        WindowGroup {
            Text("Bura UI test host")
        }
    }
}
