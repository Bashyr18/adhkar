# Names stay readable in crash reports, and the app's own classes stay whole: only library code is left out.
-dontobfuscate
-keep class com.adhkar.** { *; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-dontwarn androidx.window.extensions.**
