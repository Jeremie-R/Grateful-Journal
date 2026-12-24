# android-browser-helper refers to some of its own components by class (the launcher enables
# ManageDataLauncherActivity at start), which must keep their names to match the manifest. Keep it
# intact; the unused AndroidX and Guava code it pulls in is still removed.
-keep class com.google.androidbrowserhelper.** { *; }

# ML Kit creates its component registrars by name. Its own rules keep the classes but not their
# constructors, and without those Gemini Nano always looks missing.
-keepclassmembers class * implements com.google.firebase.components.ComponentRegistrar { <init>(); }
