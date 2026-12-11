# Add project specific ProGuard rules here.
# Keep Capacitor / WebView JS bridge methods intact in release builds
-keepattributes *Annotation*
-keepclassmembers class com.bharatbasket.customer.MainActivity$BharatNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.bharatbasket.customer.MainActivity$BharatNativeBridge { *; }
