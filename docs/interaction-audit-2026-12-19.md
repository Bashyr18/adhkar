# Adhkār interaction and animation audit

19 December 2026 · Source review against ac805f9 · Local changes only

## What 10× would mean

Measure from the input event to the first frame showing the correct result. Compare median and 95th percentile on the same device, language, data and power settings. Report speed ratios per interaction. A 10× reduction from 300 ms means 30 ms. A tap already visible on the next frame has a different goal, to keep meeting that deadline under load.

No runtime measurements were made in this pass. Counts and timings below come from the implementation. They describe work removed, not device timings.

## Changes ranked by user impact

| Priority | Interaction | What the code did | Change and remaining cost |
| --- | --- | --- | --- |
| High | Bird flight | skBeat moved a 20-pose strip by a full strip width, then stepped through fractional poses into the glide. | web/sky.css uses only poses 0–19. It holds pose 6 and completes that stroke. Sky touch handling accounts for scaled bounds and ignores the hidden flock in rain and snow. |
| High | Tasbih | Every tap calculated and parsed up to 100 SVG lines, replacing the entire dial. | web/js/v-tracker.js retains the geometry. An ordinary forward step changes at most two tick classes and one arc offset. Undo and lap boundaries update the affected range. Geometry rebuilds when tick count changes. A new day triggers history pruning. |
| High | Search | A 110 ms debounce let Enter act on the previous result. Changing a filter rescored and sorted the index. | web/js/search.js schedules once per frame, flushes pending input on Enter outside composition, reuses scores for the same query and language and normalises synonyms once per query. Fuzzy matching retains split words lazily, trading memory for less repeated allocation. |
| High | City selection | Setup and comparison waited 100 ms, location waited 120 ms. Every query scanned up to 33,698 extended rows. The browser built every starter row before showing 60. | web/js/places.js and v-salah.js reuse all prefix candidates, including those outside the display cap. Deletion and unrelated edits rescan. Nearest four use a bounded list. Browse creates 60 entries then 48 per frame and stops on detachment. A first query still pays for loading the directory. |
| High | Permission setup | A successful notification grant advanced past exact timing and battery guidance. A denial had no direct recovery action. | web/js/v-profile.js and ui.js refresh step four on return, show outstanding settings, retain a skip path and group special access by feature. Weather appears with a chosen place when the native weather bridge exists. |
| Medium | Rain | The splash centre was offset from contact. Several smoothstep bounds were reversed. Idle fade depended on display refresh. | web/js/air.js anchors the impact, sizes it by drop, fades the crown and adds a trailing ring. Puddle distortion fades at cell edges. Its background ripples remain procedural. Fades use elapsed time and the final frame clears residual rain. |
| Medium | Shared input, saving and Arabic | Pointer movement replaced a timer on each event. An immediate save could leave a second full serialisation pending. Overlapping localisation roots repeated subtree walks. | ui.js keeps one wake deadline, core.js cancels queued writes on flush, i18n.js deduplicates connected roots. Native sync and durable saves remain in place. |

## Permission decisions

- Current location remains a deliberate choice. Manual selection and coordinates work without GPS. The weather switch explains the approximate area sent to Open-Meteo before activation.
- Notifications can be skipped. Android timing and battery actions depend on the device reporting missing access. Returning from system settings refreshes the choices.
- Floating dhikr requires on-screen dhikr. Prayer-time silence requires a location. Android grants each special access independently. Native prayer silence stays off until setup finishes.
- App installation, private notebook biometrics and feature-specific system actions stay with the feature that needs them. No new manifest privileges were introduced.

## Remaining performance risks and measurement priorities

1. **Cold start and Today.** ui.js renders and names controls before the first paint. v-today.js updates the sky and countdown every second and rebuilds at prayer transitions. Separate native launch, WebView loading, script parsing, Arabic layout and first usable tap. Keep the prayer boundary and midnight correct before extending cache lifetime.
2. **Reader and tracker.** Compare sustained tapping with audio on and off, long histories, undo, target changes, completed rounds and widget imports. Track frame misses and time in storage. core.js still serialises the full state at a durable save. Changing persistence needs recovery evidence.
3. **Search and navigation.** Record cold and warm queries, Arabic input composition, backspace, rapid filter changes, search terms with no results and language changes. Compare heap use before and after fuzzy queries. A broad first term still scans the index. Consider a worker only if scoring dominates.
4. **Weather and graphics.** Observe at least two full 36-second crossings at 60 and 120 Hz, including glide, tap, RTL, sunrise, rain transitions and background return. Compare dry sky, drizzle and storm on low-end hardware. Inspect GPU cost independently of JavaScript time. Include reduced motion, canvas loss and an idle fade.
5. **Onboarding.** Cover quick and full setup, denied and revoked access, interrupted permission prompts, manual city, no network, large type, short screens, English and Arabic. Confirm each settings return updates the visible status without advancing or losing a choice.

Release status remains unchanged. These are future measurement cases and have not been executed.
