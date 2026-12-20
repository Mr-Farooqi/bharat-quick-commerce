package com.bharatbasket.customer;

import android.content.Intent;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.atomic.AtomicBoolean;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private final AtomicBoolean isDownloadingUpdate = new AtomicBoolean(false);
    private File pendingInstallApkFile = null;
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

    private final ActivityResultLauncher<Intent> unknownSourcesLauncher =
            registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
                if (pendingInstallApkFile != null && pendingInstallApkFile.exists()) {
                    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || getPackageManager().canRequestPackageInstalls()) {
                        launchApkInstaller(pendingInstallApkFile);
                    } else {
                        dispatchApkProgress("error", 0, 0, 0, "Install permission denied. Tap Update App Now to try again.");
                    }
                }
            });

    private void dispatchApkProgress(String status, int progress, long downloadedBytes, long totalBytes, String message) {
        runOnUiThread(() -> {
            try {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) return;
                JSONObject payload = new JSONObject();
                payload.put("status", status);
                payload.put("progress", progress);
                payload.put("downloadedBytes", downloadedBytes);
                payload.put("totalBytes", totalBytes);
                if (message != null) {
                    payload.put("message", message);
                }
                String js = "window.__bharatApkUpdateProgress && window.__bharatApkUpdateProgress(" + payload.toString() + ");";
                webView.evaluateJavascript(js, null);
            } catch (Exception ignored) {}
        });
    }

    private void launchApkInstaller(File apkFile) {
        runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                    pendingInstallApkFile = apkFile;
                    dispatchApkProgress("permission_needed", 100, apkFile.length(), apkFile.length(), null);
                    Intent permIntent = new Intent(
                            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                            Uri.parse("package:" + getPackageName())
                    );
                    unknownSourcesLauncher.launch(permIntent);
                    return;
                }

                Uri apkUri = FileProvider.getUriForFile(
                        MainActivity.this,
                        getPackageName() + ".fileprovider",
                        apkFile
                );
                Intent installIntent = new Intent(Intent.ACTION_VIEW);
                installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(installIntent);
                pendingInstallApkFile = null;
                dispatchApkProgress("installer_opened", 100, apkFile.length(), apkFile.length(), null);
            } catch (Exception e) {
                dispatchApkProgress("error", 0, 0, 0, "Could not open installer: " + e.getMessage());
            }
        });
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

        @JavascriptInterface
        public void downloadAndInstallApk(final String apkUrl) {
            if (apkUrl == null || apkUrl.trim().isEmpty()) {
                dispatchApkProgress("error", 0, 0, 0, "Invalid update download link.");
                return;
            }
            if (!isDownloadingUpdate.compareAndSet(false, true)) {
                return;
            }

            new Thread(() -> {
                HttpURLConnection conn = null;
                try {
                    dispatchApkProgress("downloading", 1, 0, 0, null);

                    String currentUrl = apkUrl.trim();
                    for (int hops = 0; hops < 5; hops++) {
                        URL url = new URL(currentUrl);
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "BharatBasket-Customer-Android");
                        conn.connect();

                        int code = conn.getResponseCode();
                        if (code == HttpURLConnection.HTTP_MOVED_PERM
                                || code == HttpURLConnection.HTTP_MOVED_TEMP
                                || code == 307
                                || code == 308) {
                            String location = conn.getHeaderField("Location");
                            conn.disconnect();
                            if (location == null || location.isEmpty()) break;
                            currentUrl = new URL(url, location).toString();
                            continue;
                        }
                        break;
                    }

                    if (conn == null || conn.getResponseCode() < 200 || conn.getResponseCode() >= 300) {
                        int code = conn != null ? conn.getResponseCode() : 0;
                        throw new Exception("Server returned HTTP " + code);
                    }

                    long totalBytes = conn.getContentLengthLong();
                    File outFile = new File(getCacheDir(), "BharatBasket-Update.apk");
                    if (outFile.exists()) {
                        outFile.delete();
                    }

                    try (InputStream in = new BufferedInputStream(conn.getInputStream());
                         FileOutputStream out = new FileOutputStream(outFile)) {
                        byte[] buffer = new byte[16384];
                        long downloaded = 0;
                        int lastPct = -1;
                        long lastNotifyMs = 0;
                        int count;

                        while ((count = in.read(buffer)) != -1) {
                            out.write(buffer, 0, count);
                            downloaded += count;

                            long now = System.currentTimeMillis();
                            int pct;
                            if (totalBytes > 0) {
                                pct = (int) Math.min(99, Math.max(1, (downloaded * 100L) / totalBytes));
                            } else {
                                pct = (int) Math.min(92, 5 + (downloaded / (80 * 1024)));
                            }

                            if (pct != lastPct && (now - lastNotifyMs >= 120 || pct >= 99)) {
                                lastPct = pct;
                                lastNotifyMs = now;
                                dispatchApkProgress("downloading", pct, downloaded, totalBytes, null);
                            }
                        }
                        out.flush();
                    }

                    if (outFile.length() < 100000) {
                        throw new Exception("Downloaded update file is incomplete or invalid.");
                    }

                    dispatchApkProgress("installing", 100, outFile.length(), outFile.length(), null);
                    launchApkInstaller(outFile);
                } catch (Exception e) {
                    dispatchApkProgress("error", 0, 0, 0, e.getMessage() != null ? e.getMessage() : "Update download failed.");
                } finally {
                    if (conn != null) conn.disconnect();
                    isDownloadingUpdate.set(false);
                }
            }).start();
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
