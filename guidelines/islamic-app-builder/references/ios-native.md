# iOS and iPadOS native delivery

Use only when the brief includes iOS. Adhkār provides a Swift and WKWebView implementation with Xcode and XCTest in macOS CI. Its public IPA is an unsigned preview. Verify current Apple packaging, signing and distribution rules before choosing a delivery path.

- Reuse the trusted app core and a narrow native adapter for authorized native functions. Preserve stable persisted origins and migration behavior. Validate bridge names, caller context, arguments, callbacks, app-route permissions and fallback against every supported host. Keep external content out of the privileged context.
- Define native notification authorization, schedule and refresh behavior, expiry and capped pending requests. Exercise decline, re-enable, backgrounding, foregrounding, delayed delivery, timezone shifts, midnight and pre-Fajr. For actions produced by combined reminders, verify that the label and destination match.
- Test location or compass permissions and fallback, interruption and audio behavior, safe areas, keyboard appearance, RTL, large text, VoiceOver, rotations, iPad split widths, import/export and share-sheet export as required.
- Run on a simulator and macOS CI to establish build and XCTest evidence. Confirm a signed install and hardware-dependent capabilities on physical devices. Keep an unsigned archive, a signed device build, an authorized TestFlight build and an App Store publication as distinct states.
- Use the requested distribution channel and configured signing identity. Verify bundle ID, display version, build number, platform slice, web bundle, signature or signing status, and installation behavior. Avoid producing a second release identifier unless the brief needs it.
