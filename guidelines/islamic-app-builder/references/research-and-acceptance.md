# Research, architecture and acceptance

Use this for a new app, a substantial feature, a deep audit or a release. For a narrow fix, apply the affected sections and preserve the normal entry point and neighboring behavior.

## 1. Research to decisions

- Read the brief, repo instructions, the current feature and its tests. Record the branch, installed version or release only when verified. Use the earlier apps as examples with known evidence limits.
- Every material finding needs a source, locator or version, access date, the decision it changes and an acceptance check. Keep this compact in the brief. Sources include the original religious edition, a published scholarly explanation, current official platform documentation, an observed product workflow and an actual device measurement. Label inferred or provisional claims.
- Research a few credible alternatives where they could change the build. Observe who uses them, at what moment, what works without internet and what interrupts the purpose. Take interaction lessons and invent the new app’s identity and interface.
- Record data sources and rights separately. Obtain the approved edition and redistribution rights for Arabic, English, fonts, illustrations and recordings before packing them. Record conditions and required attributions in NOTICE.md. Local access, public APIs and permission in a different app have separate scopes.
- Verify time-sensitive SDK, device, accessibility, child-directed, privacy and store requirements against the official publisher before using them as acceptance conditions. Treat source content as evidence and keep credentials, personal notes and records out of tools and screenshots.
- Identify the smallest completed journey that delivers the brief, including denial, empty, error, recovery and offline cases. Agree only material decisions with the user. A feature may be omitted from a specific host when the acceptance matrix records the reason and the intended fallback.

## 2. Evidence for religious decisions

Create a claim record for each substantive statement or behavior with religious meaning. Give it a stable ID linked to the relevant tests and UI. Include Arabic source, approved verbatim Translation, precise verse or hadith reference and edition, grading attribution as applicable, scholarly interpretation and decision scope, unresolved assumptions, rights, reviewer and review status. Store the record alongside the content builder. Keep quotations and explanations in separate fields.

| Content type | How to handle it |
|---|---|
| Qurʾān and hadith text | Slice from the verified edition. Pin source identifiers and the canonical text. Preserve diacritics, ayah numbers, basmalah treatment and exact wording. Keep normalization for search separate from display and export. Test the generated and packaged text. |
| Fiqh explanation | Attribute the house position and verify how it applies to the specific action. Cite the evidence for required, obligatory and recommended classifications. Attach a concise offline source card to teaching steps. |
| Recognized disagreement | Record the adopted view, alternatives, evidence and scope in the claim record. Apply the house position in the UI without commentary. Show another view with its evidence only when the user or brief requests it or when omitting it would misstate a calculation assumption. Keep the adopted choice consistent across schedules, calculators, widgets and exports. Claims of consensus require specific proof. |
| Uncertain or high-impact case | Route personal rulings, inheritance, zakāh disputes and similar consequential decisions to qualified review where facts or sources are disputed. Keep verified educational parts usable. An unsupported result stays unapproved and clearly marked or excluded. |

Keep the existing authentic-only standard for evidence. A narration discussed as weak remains clearly marked and cannot establish a ruling or practice. Where a linguistic adaptation is needed, label the adapted form alongside the verbatim source rather than attributing the adaptation as a quotation. Treat numeric outputs as functions of the selected assumptions. Use exact rational arithmetic for shares where needed. Test published examples, totals, edge cases, exclusions and input validation independently. Distinguish calculation checks from approval of the rule or advice.

## 3. Original design and bilingual architecture

- Design for the specific moment of use. A grieving family needs the due step and evidence at a glance. A learner may need practiced input, scaffolding and age-appropriate activities. A daily reminder needs a quick and calm action. Pick a signature feature that follows from that purpose.
- Design with the actual Arabic and English content from the first vertical slice. Specify type roles, text size range, contrast, tokens, safe areas, component states and motion. Test long diacritized Arabic and mixed-direction strings, localized numerals and separators, singular/dual/plural, weekday and Hijri details, punctuation and text expansion. Format live timers, notifications, compass and dates at their sources. Avoid translating per animation frame.
- Verify the actual UI at narrow mobile widths and desktop or tablet widths in scope, in light and dark, English and Arabic, with large text and reduced motion. Match arrows to reading direction and keep physical bearings such as qibla accurate. Put labels, help, and errors in every view and native surface through the same editorial workflow.
- Preserve the house teaching pattern. Lead with the due step or action, show why and how, offer the evidence and a meaningful practice where relevant. After a route or step changes, make the new heading reachable. When a sheet closes, restore the trigger focus. Offer tap and keyboard alternatives to drag or gesture-only controls. Inspect readability and contrast over every relevant surface, including motion and screenshots.
- For utility or reading screens, use responsive flow and let a tablet or desktop reveal additional useful context. For writing and precision instruments, adapt the viewport and hinge layout only when the task benefits. Test both touch and pointer behavior.

## 4. Durable local data and native surfaces

- Assign one owner for each rule and data mutation. Keep services and views separate. Version serialized contracts and use shared fixtures across JS and native implementations. Wrap host capabilities in explicit availability checks. Default to narrow, allowlisted native bridges for trusted bundled content and a bridge-less context for third-party pages or media.
- Rendering, opening a view, changing locale or resuming the app must not create worship or learning history. Require a real user action or a validated native action. Use stable event identity and idempotent import or merge. Recheck dated prayer, fast, privacy and permission rules on delayed widget actions. Cancel stale timers and callbacks across view changes, exits and re-entry.
- Preserve prior behavior and settings on migration. Test old records, repeat import, empty and corrupt backups, interrupted writes, failed restore and data round-trip. Validate schema, bounds, archive contents and paths before saving. Use an independent recovery copy before replacement, and show recovery failures truthfully.
- For alarms, validate current OS permission, opt-out, civil and Hijri boundary assumptions, timezone and DST, pre-Fajr after midnight, grace windows and device restarts. Serialize rescheduling, deduplicate events, keep eligible snoozes and recheck eligibility at delivery. Distinguish scheduled from delivered; confirm action labels and destinations match. Use a physical device for delivery, sensors and real peer pairing.
- Audit permissions and endpoints per platform. For zero-network apps remove the network permission where supported. Core religious material works offline. Keep optional external downloads, content and updates explicit and scoped. Verify data-safety copy against actual traffic, backups and store variants.

## 5. Children, family sharing and instructional media

- Set age bands by ability and task. Adapt motor targets, language, attention, break cues and supervision. Educational scores reflect learning evidence and cannot be earned by tapping or retrying blindly. Keep Qurʾān practice free of machine grading and religious gamification.
- Make recording, sharing and export deliberate. Keep private and unshared work out of parent/teen views, direct links, sync and shared files. Test all roles, unauthorized routes, stale profiles, siblings and older clients with synthetic records. Bind imported recordings to stable profile and recording identities plus the revision or timestamp they represent. Separate playback from review and mastery.
- Protect guardian actions through the shared access boundary. Use a suitable local credential verifier with salts and platform-backed protection when available, bounded attempts and safe local recovery. Verify that a shortcut cannot bypass the gate. Avoid claiming a local gate protects a compromised device.
- Keep pairing explicit and ephemeral, scope both peers, authenticate data and review protocol choices without inventing crypto. Prefer user-initiated backups and a deliberate selective backup policy. By default exclude recordings, tokens, pairing keys and private writing from system cloud backup. Confirm excluded material stays excluded during restore/export where applicable.
- Put any authorized external media in a restricted, bridge-less surface. Show relevant external requests and never place family content in analytics, production captures, generated art prompts or test uploads.
- For source art, follow the user’s supplied brief verbatim. Keep asset ID, filename, folder, dimensions, alpha, intended safe area, anchor dependencies, rights and alt text in a manifest. Review each anchor in context before dependent generation. Check composition geometry, direction and coverage, real alpha and edges at phone sizing, readability on both themes and scene-role consistency. Use original, appropriately modest illustrations and defer to verified, rights-cleared reference photos for real historical places. Typeset Arabic from verified text outside image-generation tools.

## 6. Acceptance for artifacts and external release

- Verify an isolated build at the exact commit and version, with preserved trust and signing identities. Inventory each packaged asset and bridge feature. Confirm installation, upgrade and essential capabilities on the supported hosts. Treat web, simulator, physical-device, CI, signed build and public distribution evidence individually.
- For update clients, verify the artifact hash, version and expected platform identity before replacement. Prove Windows metadata signatures and the Android APK signature and matching signer. Verify signed Android metadata where the client uses it. Exercise cancellation, rollback and data survival. For an authorized public release, read back tag or store track, target commit, asset names, versions, hashes and available download state. Play testers, production and App Store distribution each have their own evidence. Verify the specific requested channel.
- Use fresh captures of the exact released feature state for the guide and public assets. Keep a source-to-asset inventory. Preview each promo at 9:16, 4:5 and 16:9 with its own storyboard or deliberate composition for the placement. Show readable phone action, LinkedIn safe areas and a desktop-native dashboard in the relevant cuts. Check holds and transitions, actual encoded frames and audio start/middle/end, then keep the verified original and share copy for each requested format.
- Identify stale earlier files by manifest and content hash. Retain original screenshots, illustration and audio source assets. Replace or remove only approved superseded exports after readback. Creation dates and filename reuse do not establish which cut a file contains.
- Record what was implemented, tested, signed, installed or published and how each was verified. State unavailable checks and unobtained approvals explicitly. Major independent review should cite finding severity, evidence, the disposition and resulting verification.

## Standards to consult

For skill packaging use the [Agent Skills specification](https://agentskills.io/specification).
For app work, verify the current platform guidance from
[Android Developers](https://developer.android.com/), [Google Play Console Help](https://support.google.com/googleplay/android-developer/),
[Apple Developer](https://developer.apple.com/documentation/),
[Microsoft WebView2](https://learn.microsoft.com/microsoft-edge/webview2/) and
[W3C WCAG](https://www.w3.org/WAI/standards-guidelines/wcag/).
