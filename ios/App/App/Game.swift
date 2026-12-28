import UIKit
import Capacitor

/// Shows the game. No status bar, and the screen edges belong to the game first.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GamePlugin())
        webView?.allowsBackForwardNavigationGestures = false
    }
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { false }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .top] }

    #if DEBUG
    /// The automatic check on GitHub starts the app with -autoplay, because nobody is there to tap Play.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard ProcessInfo.processInfo.arguments.contains("-autoplay") else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in
            self?.webView?.evaluateJavaScript("document.getElementById('play').click()", completionHandler: nil)
        }
    }
    #endif
}

/// The saved game as a file, and vibration. The other side is src/native.ts.
@objc(GamePlugin)
class GamePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GamePlugin"
    let jsName = "Game"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buzz", returnType: CAPPluginReturnPromise)
    ]

    /// In Application Support, so it is part of the phone's backup and moves to a new phone.
    private func file() throws -> URL {
        try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
            .appendingPathComponent("save.json")
    }

    @objc func save(_ call: CAPPluginCall) {
        guard let text = call.getString("text"), !text.isEmpty else { call.reject("nothing to save"); return }
        do { try Data(text.utf8).write(to: file(), options: .atomic); call.resolve() } catch { call.reject("not saved") }
    }

    @objc func load(_ call: CAPPluginCall) {
        let text = (try? file()).flatMap { try? String(contentsOf: $0, encoding: .utf8) }
        call.resolve(["text": text ?? ""])
    }

    @objc func buzz(_ call: CAPPluginCall) {
        let kind = call.getString("kind") ?? "light"
        DispatchQueue.main.async {
            switch kind {
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "warning": UINotificationFeedbackGenerator().notificationOccurred(.warning)
            case "heavy": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
            default: UIImpactFeedbackGenerator(style: .light).impactOccurred()
            }
            call.resolve()
        }
    }
}
