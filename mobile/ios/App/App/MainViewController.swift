import UIKit
import Capacitor

/// Vista principale dell'app: registra i componenti nativi scritti per Equistasi Point.
class MainViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(WatchBridgePlugin())
        bridge?.registerPluginInstance(ScreenGuardPlugin())
    }
}

/// Protezione dei video: avvisa la web app quando lo schermo viene registrato o duplicato (evento "capture"),
/// così il video si ferma e viene nascosto finché la registrazione è attiva (js/video-mark.js).
/// iOS non permette di impedire la registrazione: si può solo sapere che è in corso.
@objc(ScreenGuardPlugin)
public class ScreenGuardPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ScreenGuardPlugin"
    public let jsName = "ScreenGuard"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "secure", returnType: CAPPluginReturnPromise)
    ]

    override public func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(captureChanged), name: UIScreen.capturedDidChangeNotification, object: nil)
    }

    @objc private func captureChanged() {
        DispatchQueue.main.async {
            self.notifyListeners("capture", data: ["captured": UIScreen.main.isCaptured])
        }
    }

    @objc func status(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["captured": UIScreen.main.isCaptured])
        }
    }

    /// Su Android blocca foto e registrazione dello schermo; su iPhone non esiste l'equivalente: non fa nulla.
    @objc func secure(_ call: CAPPluginCall) {
        call.resolve()
    }
}
