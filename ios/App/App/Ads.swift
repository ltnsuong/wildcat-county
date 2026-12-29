import UIKit
import Capacitor
import GoogleMobileAds
import UserMessagingPlatform

/// Rewarded films from Google AdMob. The other side is src/store.ts.
/// Nothing is sent to Google before the player taps Watch, and only ads that do not follow the player are asked for.
@MainActor
final class Films: NSObject, FullScreenContentDelegate {
    static let shared = Films()

    /// Google's own test film while developing. The store version takes the unit from Info.plist; while that is empty, the game offers no films.
    static var unit: String {
        #if DEBUG
        return "ca-app-pub-3940256099942544/1712485313"
        #else
        return Bundle.main.object(forInfoDictionaryKey: "WildcatFilmUnit") as? String ?? ""
        #endif
    }

    private var started = false, earned = false
    private var film: RewardedAd?
    private var closed: CheckedContinuation<Void, Never>?

    /// In some countries the law wants the choices about advertising to stay open to the player.
    var choices: Bool { ConsentInformation.shared.privacyOptionsRequirementStatus == .required }

    /// Consent where the law asks for it, then one film. True when it was watched to its end.
    func watch(from screen: UIViewController, muted: Bool) async throws -> Bool {
        guard closed == nil else { return false }
        try await ConsentInformation.shared.requestConsentInfoUpdate(with: RequestParameters())
        try await ConsentForm.loadAndPresentIfRequired(from: screen)
        guard ConsentInformation.shared.canRequestAds else { return false }
        if !started {
            let set = MobileAds.shared.requestConfiguration
            set.maxAdContentRating = .general
            set.publisherPrivacyPersonalizationState = .disabled
            await MobileAds.shared.start()
            started = true
        }
        MobileAds.shared.isApplicationMuted = muted
        let request = GoogleMobileAds.Request(), extras = Extras()
        extras.additionalParameters = ["npa": "1"]
        request.register(extras)
        let ad = try await RewardedAd.load(with: Films.unit, request: request)
        film = ad; earned = false
        ad.fullScreenContentDelegate = self
        await withCheckedContinuation { (done: CheckedContinuation<Void, Never>) in
            closed = done
            ad.present(from: screen) { [weak self] in self?.earned = true }
        }
        film = nil
        return earned
    }

    private func end() { closed?.resume(); closed = nil }
    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) { end() }
    func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) { end() }
}

extension GamePlugin {
    @objc func filmReady(_ call: CAPPluginCall) {
        Task { @MainActor in call.resolve(["state": Films.unit.isEmpty ? "none" : "ready", "choices": Films.shared.choices]) }
    }

    @objc func film(_ call: CAPPluginCall) {
        let muted = call.getBool("muted") ?? false
        Task { @MainActor in
            guard !Films.unit.isEmpty, let screen = self.bridge?.viewController else { call.resolve(["state": "none"]); return }
            do { call.resolve(["state": try await Films.shared.watch(from: screen, muted: muted) ? "done" : "stopped"]) } catch { call.resolve(["state": "none"]) }
        }
    }

    @objc func filmChoices(_ call: CAPPluginCall) {
        Task { @MainActor in
            if let screen = self.bridge?.viewController { try? await ConsentForm.presentPrivacyOptionsForm(from: screen) }
            call.resolve()
        }
    }
}
