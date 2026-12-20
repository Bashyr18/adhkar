# Google Play phone and watch

Use JDK 17, Android SDK 36 and Gradle 8.14.3. Run the normal content build first.
Run `python -I companion/stage.py` then `gradle -p companion bundleRelease`.
Only publish the resulting phone and watch bundles from each module's build/outputs/bundle/release directory.
The direct APKs retain their legacy IDs and independent preferences. The two Play bundles share com.b3labs.adhkar and the same signing identity.
Enable Wear OS sync on the phone and select Follow phone on the watch. The phone owns settings and sends a restricted snapshot.
Watch changes are collected on the next phone app resume. Prayer updates carry event timestamps. Tap totals are cumulative per phrase and day, reconciled per node, with a seven-day outbound window.
Use a paired Play test phone and watch to check reconnects, offline taps, a changed time zone, disable, and repeated deliveries. Check the Tile and complication when location is missing.
