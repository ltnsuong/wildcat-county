import UIKit
import Capacitor
import StoreKit

/// Shows the game. No status bar, and the screen edges belong to the game first.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GamePlugin())
        webView?.allowsBackForwardNavigationGestures = false
    }
    override var prefersStatusBarHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { [.bottom, .top] }

    #if DEBUG
    /// The automatic check on GitHub starts the app with -autoplay, because nobody is there to tap Play and to name a character.
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard ProcessInfo.processInfo.arguments.contains("-autoplay") else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [weak self] in
            self?.webView?.evaluateJavaScript("""
            // A slow simulator needs a while until the game listens to the button
            const naming = setInterval(() => {
              if (!window.__game) return;
              window.__since ??= Math.round(performance.now() / 1000);
              if (document.body.classList.contains('playing')) { clearInterval(naming); return; }
              const name = document.querySelector('#maker input');
              if (name && !document.getElementById('maker').hidden) { name.value = 'Tester'; name.dispatchEvent(new Event('input')); document.querySelector('#maker .go').click(); }
              else if (!document.getElementById('title').hidden) document.getElementById('play').click();
            }, 3000); 0
            """, completionHandler: nil)
            self?.report()
        }
    }

    /// Writes down every few seconds what the page is doing, for the automatic check.
    private func report() {
        DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in
            self?.webView?.evaluateJavaScript("""
            [document.readyState, document.body.className, 'maker ' + !document.getElementById('maker').hidden, window.__game ? 'frames ' + __game.info().calls + ' ratio ' + __game.info().ratio : 'no game', document.getElementById('play').textContent, 'game ready after ' + window.__since + ' s', 'saved ' + !!localStorage.getItem('wildcat-county/save')].join(' | ')
            """) { value, error in
                let text = "\(Date()) \(value ?? "-") \(error.map { String(describing: $0) } ?? "")"
                if let folder = try? FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true) { try? Data(text.utf8).write(to: folder.appendingPathComponent("check.txt")) }
                self?.report()
            }
        }
    }
    #endif
}

/// The saved game as a file, vibration, and the shop below. The other side is src/native.ts.
@objc(GamePlugin)
class GamePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "GamePlugin"
    let jsName = "Game"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "save", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buzz", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "products", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "unfinished", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "finish", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "filmReady", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "film", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "filmChoices", returnType: CAPPluginReturnPromise)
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

/// Coins from the App Store. The other side is src/store.ts.
/// A purchase is finished only after the game has saved the coins, so a crash in between loses nothing.
extension GamePlugin {
    @objc func products(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let found = try await Product.products(for: ids)
                call.resolve(["list": found.map { ["id": $0.id, "price": $0.displayPrice] }])
            } catch { call.reject("no shop") }
        }
    }

    @objc func buy(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        Task { @MainActor in
            do {
                guard let product = try await Product.products(for: [id]).first else { call.resolve(["state": "failed"]); return }
                switch try await product.purchase() {
                case .success(.verified): call.resolve(["state": "done"])
                case .success(.unverified): call.resolve(["state": "failed"])
                case .userCancelled: call.resolve(["state": "cancelled"])
                case .pending: call.resolve(["state": "pending"])
                @unknown default: call.resolve(["state": "failed"])
                }
            } catch { call.resolve(["state": "failed"]) }
        }
    }

    /// Paid, checked by the system, and not yet handed over.
    @objc func unfinished(_ call: CAPPluginCall) {
        Task {
            var list: [[String: String]] = []
            for await result in Transaction.unfinished {
                if case .verified(let t) = result, t.revocationDate == nil { list.append(["tx": String(t.id), "id": t.productID]) }
            }
            call.resolve(["list": list])
        }
    }

    @objc func finish(_ call: CAPPluginCall) {
        let tx = call.getString("tx") ?? ""
        Task {
            for await result in Transaction.unfinished {
                if case .verified(let t) = result, String(t.id) == tx { await t.finish() }
            }
            call.resolve()
        }
    }
}
