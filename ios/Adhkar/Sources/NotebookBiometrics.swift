import Foundation
import LocalAuthentication
import Security
import UIKit

/// One Keychain item per installation, scoped to the current notebook's public salt.
/// Only the derived AES key reaches this bridge. No device-passcode or watch fallback.
final class NotebookBiometrics {
    private static let queue = DispatchQueue(label: "com.adhkar.app.notebook", qos: .userInitiated)
    private static let base: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.adhkar.app.private-notebook.v1",
        kSecAttrSynchronizable as String: false
    ]
    private var active: LAContext?
    private var deferred: (() -> Void)?

    func type() -> String {
        let context = LAContext()
        guard context.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else { return "" }
        switch context.biometryType {
        case .faceID: return "face"
        case .touchID: return "touch"
        default: return ""
        }
    }

    func cancel() {
        deferred = nil
        active?.invalidate()
        active = nil
    }

    // The system sheet can briefly leave the scene inactive. A real background
    // transition calls cancel(), discarding any result before the next activation.
    func resume() {
        let deliver = deferred
        deferred = nil
        deliver?()
    }

    private static func clear() -> Bool {
        let status = SecItemDelete(base as CFDictionary)
        return status == errSecSuccess || status == errSecItemNotFound
    }

    func request(action: String, id: String, salt: String, key: String, arabic: Bool,
                 reply: @escaping (String, String) -> Void) {
        if action == "cancel" { cancel(); return }
        if action == "clear" {
            cancel()
            Self.queue.async {
                let success = Self.clear()
                if !id.isEmpty { DispatchQueue.main.async { reply(id, success ? "ok" : "") } }
            }
            return
        }
        let enable = action == "enable"
        guard active == nil, UIApplication.shared.applicationState == .active,
              !type().isEmpty, id.count == 16, salt.count == 24, Data(base64Encoded: salt)?.count == 16,
              enable ? (key.count == 44 && Data(base64Encoded: key)?.count == 32) : (action == "unlock" && key.isEmpty)
        else { reply(id, ""); return }

        let context = LAContext()
        active = context
        context.localizedFallbackTitle = ""
        context.touchIDAuthenticationAllowableReuseDuration = 0
        context.localizedReason = enable
            ? (arabic ? "تفعيل البصمة للدفتر" : "Enable biometric unlock for your private notebook")
            : (arabic ? "فتح الدفتر الخاص" : "Unlock your private notebook")
        let finish: (String) -> Void = { [weak self] result in
            DispatchQueue.main.async { [weak self] in
                guard let self = self, self.active === context else { return }
                let send = { [weak self] in
                    guard let self = self, self.active === context else { return }
                    self.cancel()
                    reply(id, result)
                }
                if UIApplication.shared.applicationState == .active { send() }
                else { self.deferred = send }
            }
        }
        if enable {
            context.evaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, localizedReason: context.localizedReason) {
                [weak self] success, _ in
                DispatchQueue.main.async { [weak self] in
                    guard self?.active === context else { return }
                    guard success else { finish(""); return }
                    Self.queue.async {
                        guard let access = SecAccessControlCreateWithFlags(nil,
                                kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet, nil),
                              let data = Data(base64Encoded: key), Self.clear()
                        else { finish(""); return }
                        var item = Self.base
                        item[kSecAttrAccount as String] = salt
                        item[kSecAttrAccessControl as String] = access
                        item[kSecValueData as String] = data
                        item[kSecUseAuthenticationContext as String] = context
                        finish(SecItemAdd(item as CFDictionary, nil) == errSecSuccess ? "ok" : "")
                    }
                }
            }
        } else {
            // Keychain itself gates the read against the original biometric set.
            Self.queue.async {
                var query = Self.base
                query[kSecAttrAccount as String] = salt
                query[kSecUseAuthenticationContext as String] = context
                query[kSecReturnData as String] = true
                query[kSecMatchLimit as String] = kSecMatchLimitOne
                var result: CFTypeRef?
                guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
                      let data = result as? Data, data.count == 32
                else { finish(""); return }
                finish(data.base64EncodedString())
            }
        }
    }
}
