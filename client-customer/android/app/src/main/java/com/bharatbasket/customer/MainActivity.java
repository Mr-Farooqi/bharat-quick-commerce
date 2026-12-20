package com.bharatbasket.customer;

import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    private Insets latestSysBars = Insets.NONE;
    private Insets latestIme = Insets.NONE;
    private Boolean lastKeyboardVisible = null;

    private void dispatchKeyboardVisibility(boolean visible) {
        if (lastKeyboardVisible != null && lastKeyboardVisible == visible) {
            return;
        }
        lastKeyboardVisible = visible;
        runOnUiThread(() -> {
            try {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) return;
                String js = "window.__bharatKeyboardChange && window.__bharatKeyboardChange(" + (visible ? "true" : "false") + ");";
                webView.evaluateJavascript(js, null);
            } catch (Exception ignored) {}
        });
    }

    private void applySafeContentPadding(View rootContent) {
        if (rootContent == null || rootContent.getHeight() <= 0) return;
        View decorView = rootContent.getRootView();
        if (decorView == null || decorView.getHeight() <= 0) return;

        int[] decorLoc = new int[2];
        int[] contentLoc = new int[2];
        decorView.getLocationOnScreen(decorLoc);
        rootContent.getLocationOnScreen(contentLoc);

        int decorBottom = decorLoc[1] + decorView.getHeight();
        int contentBottom = contentLoc[1] + rootContent.getHeight();
        int alreadyTrimmedBottom = Math.max(0, decorBottom - contentBottom);

        int desiredBottom = Math.max(latestSysBars.bottom, latestIme.bottom);
        int neededBottom = Math.max(0, desiredBottom - alreadyTrimmedBottom);

        if (rootContent.getPaddingLeft() != latestSysBars.left
                || rootContent.getPaddingTop() != latestSysBars.top
                || rootContent.getPaddingRight() != latestSysBars.right
                || rootContent.getPaddingBottom() != neededBottom) {
            rootContent.setPadding(latestSysBars.left, latestSysBars.top, latestSysBars.right, neededBottom);
        }
    }

    public class BharatNativeBridge {
        @JavascriptInterface
        public String getInstallInfo() {
            try {
                PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
                long vCode = Build.VERSION.SDK_INT >= 28 ? pInfo.getLongVersionCode() : pInfo.versionCode;
                return "{\"versionCode\":" + vCode +
                       ",\"firstInstallTime\":" + pInfo.firstInstallTime +
                       ",\"lastUpdateTime\":" + pInfo.lastUpdateTime + "}";
            } catch (Exception e) {
                return "{}";
            }
        }

        @JavascriptInterface
        public void setStatusBarTheme(final String hexColor, final boolean darkIcons) {
            runOnUiThread(() -> {
                try {
                    getWindow().setStatusBarColor(Color.parseColor(hexColor));
                    WindowInsetsControllerCompat controller =
                            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                    if (controller != null) {
                        controller.setAppearanceLightStatusBars(darkIcons);
                    }
                } catch (Exception ignored) {}
            });
        }
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        // Expose native Android package version & install/re-install timestamps to WebView
        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.setBackgroundColor(Color.parseColor("#F4F6FB"));
            webView.addJavascriptInterface(new BharatNativeBridge(), "BharatAndroid");
        }

        // Handle Android hardware Back button cleanly (exit category/modal/orders before closing app)
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) {
                    setEnabled(false);
                    getOnBackPressedDispatcher().onBackPressed();
                    setEnabled(true);
                    return;
                }
                webView.evaluateJavascript(
                    "(function(){ try { return window.__bharatHandleBack ? Boolean(window.__bharatHandleBack()) : false; } catch(e){ return false; } })()",
                    result -> {
                        if ("true".equals(result)) {
                            return;
                        }
                        if (webView.canGoBack()) {
                            webView.goBack();
                            return;
                        }
                        setEnabled(false);
                        getOnBackPressedDispatcher().onBackPressed();
                        setEnabled(true);
                    }
                );
            }
        });

        // Dark status bar blends into the night-sky hero header with crisp light icons
        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(true);
        }

        getWindow().setStatusBarColor(Color.parseColor("#10141C"));
        getWindow().setNavigationBarColor(Color.parseColor("#F4F6FB"));

        // Pad content safely away from status bar & bottom navigation/gesture bar without double-resizing on keyboard open
        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(Color.parseColor("#F4F6FB"));
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
                latestSysBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                latestIme = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

                boolean imeVisible = latestIme.bottom > (latestSysBars.bottom + 80);
                dispatchKeyboardVisibility(imeVisible);

                applySafeContentPadding(v);
                v.post(() -> applySafeContentPadding(v));
                return WindowInsetsCompat.CONSUMED;
            });

            rootView.addOnLayoutChangeListener((v, left, top, right, bottom, oldLeft, oldTop, oldRight, oldBottom) -> {
                if (bottom != oldBottom || top != oldTop) {
                    v.post(() -> applySafeContentPadding(v));
                }
            });
        }
    }
}
