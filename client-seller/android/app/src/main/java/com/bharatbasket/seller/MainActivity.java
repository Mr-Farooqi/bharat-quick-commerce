package com.bharatbasket.seller;

import android.Manifest;
import android.app.ActivityManager;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private final AtomicBoolean isOtaSyncing = new AtomicBoolean(false);
    private ScheduledExecutorService orderPoller = null;
    private Insets latestSysBars = Insets.NONE;
    private Insets latestIme = Insets.NONE;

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

    private void dispatchOtaProgress(String status, int progress, long downloadedBytes, long totalBytes, String message, Runnable onJsDone) {
        runOnUiThread(() -> {
            try {
                WebView webView = (bridge != null) ? bridge.getWebView() : null;
                if (webView == null) {
                    if (onJsDone != null) onJsDone.run();
                    return;
                }
                JSONObject payload = new JSONObject();
                payload.put("status", status);
                payload.put("progress", progress);
                payload.put("downloadedBytes", downloadedBytes);
                payload.put("totalBytes", totalBytes);
                if (message != null) {
                    payload.put("message", message);
                }
                String js = "window.__bharatOtaProgress && window.__bharatOtaProgress(" + payload.toString() + ");";
                webView.evaluateJavascript(js, value -> {
                    if (onJsDone != null) onJsDone.run();
                });
            } catch (Exception ignored) {
                if (onJsDone != null) onJsDone.run();
            }
        });
    }

    private void deleteRecursive(File target) {
        if (target == null || !target.exists()) return;
        if (target.isDirectory()) {
            File[] children = target.listFiles();
            if (children != null) {
                for (File child : children) {
                    deleteRecursive(child);
                }
            }
        }
        target.delete();
    }

    public class BharatNativeBridge {
        @JavascriptInterface
        public String getInstallInfo() {
            try {
                PackageInfo pInfo = getPackageManager().getPackageInfo(getPackageName(), 0);
                long vCode = Build.VERSION.SDK_INT >= 28 ? pInfo.getLongVersionCode() : pInfo.versionCode;
                return "{\"versionCode\":" + vCode +
                       ",\"firstInstallTime\":" + pInfo.firstInstallTime +
                       ",\"lastUpdateTime\":" + pInfo.lastUpdateTime +
                       ",\"hasOtaLoader\":true}";
            } catch (Exception e) {
                return "{\"hasOtaLoader\":true}";
            }
        }

        @JavascriptInterface
        public boolean areNotificationsEnabled() {
            return SellerNotificationHelper.areNotificationsEnabled(getApplicationContext());
        }

        @JavascriptInterface
        public boolean isBatteryOptimizationIgnored() {
            return SellerNotificationHelper.isBatteryOptimizationIgnored(getApplicationContext());
        }

        @JavascriptInterface
        public void openBatterySettings() {
            runOnUiThread(() -> {
                try {
                    Intent intent = new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
                    startActivity(intent);
                } catch (Exception ignored) {
                    try {
                        Intent fallback = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                        fallback.setData(android.net.Uri.parse("package:" + getPackageName()));
                        startActivity(fallback);
                    } catch (Exception ignored2) {}
                }
            });
        }

        @JavascriptInterface
        public void setSellerSession(final String token, final String shopId) {
            SellerNotificationHelper.saveSellerSession(getApplicationContext(), token, shopId);
            SellerNotificationHelper.startMonitorService(getApplicationContext());
            SellerNotificationHelper.scheduleBackgroundJob(getApplicationContext());
            SellerNotificationHelper.scheduleQuickAlarm(getApplicationContext(), 25000L);
            new Thread(() -> SellerNotificationHelper.fetchAndAlertNewOrdersSync(getApplicationContext())).start();
        }

        @JavascriptInterface
        public void clearSellerSession() {
            SellerNotificationHelper.clearSellerSession(getApplicationContext());
            SellerNotificationHelper.stopMonitorService(getApplicationContext());
        }

        @JavascriptInterface
        public boolean notifyNewOrder(final String orderId, final String orderNumber, final String customerName, final String totalAmount, final int itemsCount) {
            return SellerNotificationHelper.showOrderAlertNotification(
                    getApplicationContext(),
                    orderId,
                    orderNumber,
                    customerName,
                    totalAmount,
                    itemsCount,
                    false
            );
        }

        @JavascriptInterface
        public boolean testOrderAlert() {
            return SellerNotificationHelper.showOrderAlertNotification(
                    getApplicationContext(),
                    "test_" + System.currentTimeMillis(),
                    "BB-TEST",
                    "Test Customer",
                    "499",
                    3,
                    true
            );
        }

        @JavascriptInterface
        public void stopOrderAlert() {
            SellerNotificationHelper.stopLoudOrderAlarm();
        }

        @JavascriptInterface
        public void openNotificationSettings() {
            runOnUiThread(() -> {
                try {
                    if (Build.VERSION.SDK_INT >= 33 && ContextCompat.checkSelfPermission(
                            MainActivity.this, Manifest.permission.POST_NOTIFICATIONS)
                            != PackageManager.PERMISSION_GRANTED) {
                        ActivityCompat.requestPermissions(
                                MainActivity.this,
                                new String[]{Manifest.permission.POST_NOTIFICATIONS},
                                1001
                        );
                        return;
                    }
                    Intent intent = new Intent();
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        intent.setAction(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
                        intent.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                    } else {
                        intent.setAction(Settings.ACTION_APPLICATION_DETAILS_SETTINGS);
                        intent.setData(android.net.Uri.parse("package:" + getPackageName()));
                    }
                    startActivity(intent);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void setAppTaskIcon(final String imageSource) {
            new Thread(() -> {
                HttpURLConnection conn = null;
                try {
                    File cacheFile = new File(getFilesDir(), "custom_notif_logo.png");
                    if (imageSource == null || imageSource.trim().isEmpty()
                            || "/logo.webp".equals(imageSource.trim())
                            || "/logo.png".equals(imageSource.trim())) {
                        if (cacheFile.exists()) cacheFile.delete();
                        Bitmap defBmp = BitmapFactory.decodeResource(getResources(), R.mipmap.ic_launcher);
                        if (defBmp != null) {
                            runOnUiThread(() -> {
                                try {
                                    setTaskDescription(new ActivityManager.TaskDescription(
                                            getString(R.string.app_name), defBmp));
                                } catch (Exception ignored) {}
                            });
                        }
                        return;
                    }

                    URL url = new URL(imageSource.trim());
                    conn = (HttpURLConnection) url.openConnection();
                    conn.setConnectTimeout(10000);
                    conn.setReadTimeout(15000);
                    conn.setInstanceFollowRedirects(true);
                    if (conn.getResponseCode() >= 200 && conn.getResponseCode() < 300) {
                        Bitmap rawBmp;
                        try (InputStream is = new BufferedInputStream(conn.getInputStream())) {
                            rawBmp = BitmapFactory.decodeStream(is);
                        }
                        if (rawBmp != null) {
                            Bitmap scaled = Bitmap.createScaledBitmap(rawBmp, 192, 192, true);
                            try (FileOutputStream fos = new FileOutputStream(cacheFile)) {
                                scaled.compress(Bitmap.CompressFormat.PNG, 100, fos);
                            }
                            runOnUiThread(() -> {
                                try {
                                    setTaskDescription(new ActivityManager.TaskDescription(
                                            getString(R.string.app_name), scaled));
                                } catch (Exception ignored) {}
                            });
                        }
                    }
                } catch (Exception ignored) {
                } finally {
                    if (conn != null) conn.disconnect();
                }
            }).start();
        }

        @JavascriptInterface
        public void applyWebBundleUpdate(final String bundleUrl, final String bundleId) {
            if (bundleUrl == null || !bundleUrl.trim().startsWith("https://")) {
                dispatchOtaProgress("error", 0, 0, 0, "Invalid secure update bundle URL.", null);
                return;
            }
            if (!isOtaSyncing.compareAndSet(false, true)) {
                return;
            }

            new Thread(() -> {
                HttpURLConnection conn = null;
                File tempZip = new File(getCacheDir(), "seller-ota-temp.zip");
                File targetDir = null;
                try {
                    dispatchOtaProgress("downloading", 2, 0, 0, null, null);

                    String currentUrl = bundleUrl.trim();
                    for (int hops = 0; hops < 5; hops++) {
                        URL url = new URL(currentUrl);
                        conn = (HttpURLConnection) url.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "BharatBasket-Seller-Android");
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
                        throw new Exception("Update server returned HTTP " + code);
                    }

                    long totalBytes = conn.getContentLengthLong();
                    if (tempZip.exists()) tempZip.delete();

                    try (InputStream in = new BufferedInputStream(conn.getInputStream());
                         FileOutputStream out = new FileOutputStream(tempZip)) {
                        byte[] buffer = new byte[16384];
                        long downloaded = 0;
                        int lastPct = -1;
                        long lastNotifyMs = 0;
                        int count;

                        while ((count = in.read(buffer)) != -1) {
                            out.write(buffer, 0, count);
                            downloaded += count;

                            long now = System.currentTimeMillis();
                            int pct = totalBytes > 0
                                    ? (int) Math.min(85, Math.max(3, (downloaded * 85L) / totalBytes))
                                    : (int) Math.min(80, 5 + (downloaded / (32 * 1024)));

                            if (pct != lastPct && (now - lastNotifyMs >= 100 || pct >= 85)) {
                                lastPct = pct;
                                lastNotifyMs = now;
                                dispatchOtaProgress("downloading", pct, downloaded, totalBytes, null, null);
                            }
                        }
                        out.flush();
                    }

                    if (tempZip.length() < 4096) {
                        throw new Exception("Downloaded update package is incomplete.");
                    }

                    dispatchOtaProgress("applying", 90, tempZip.length(), tempZip.length(), null, null);

                    String safeId = (bundleId != null && !bundleId.trim().isEmpty())
                            ? bundleId.replaceAll("[^a-zA-Z0-9_-]", "")
                            : String.valueOf(System.currentTimeMillis());
                    File otaRoot = new File(getFilesDir(), "ota_bundles");
                    if (!otaRoot.exists()) otaRoot.mkdirs();

                    targetDir = new File(otaRoot, "b_" + safeId + "_" + System.currentTimeMillis());
                    if (targetDir.exists()) deleteRecursive(targetDir);
                    targetDir.mkdirs();

                    String canonicalDest = targetDir.getCanonicalPath() + File.separator;

                    try (ZipInputStream zis = new ZipInputStream(new BufferedInputStream(new FileInputStream(tempZip)))) {
                        ZipEntry entry;
                        byte[] buf = new byte[16384];
                        while ((entry = zis.getNextEntry()) != null) {
                            String entryName = entry.getName().replace('\\', '/');
                            while (entryName.startsWith("/")) {
                                entryName = entryName.substring(1);
                            }
                            if (entryName.isEmpty()) continue;

                            File outFile = new File(targetDir, entryName);
                            String canonicalOut = outFile.getCanonicalPath();
                            if (!canonicalOut.startsWith(canonicalDest)) {
                                throw new SecurityException("Blocked invalid bundle entry path.");
                            }

                            if (entry.isDirectory()) {
                                outFile.mkdirs();
                            } else {
                                File parent = outFile.getParentFile();
                                if (parent != null && !parent.exists()) parent.mkdirs();
                                try (FileOutputStream fos = new FileOutputStream(outFile)) {
                                    int n;
                                    while ((n = zis.read(buf)) != -1) {
                                        fos.write(buf, 0, n);
                                    }
                                }
                            }
                            zis.closeEntry();
                        }
                    }

                    File indexFile = new File(targetDir, "index.html");
                    if (!indexFile.exists() || indexFile.length() < 100) {
                        throw new Exception("Invalid update package (missing index.html).");
                    }

                    File[] existingDirs = otaRoot.listFiles();
                    if (existingDirs != null) {
                        for (File dir : existingDirs) {
                            if (!dir.getAbsolutePath().equals(targetDir.getAbsolutePath())) {
                                deleteRecursive(dir);
                            }
                        }
                    }

                    final String finalPath = targetDir.getAbsolutePath();
                    SharedPreferences prefs = getSharedPreferences(
                            com.getcapacitor.plugin.WebView.WEBVIEW_PREFS_NAME,
                            MODE_PRIVATE
                    );
                    prefs.edit()
                            .putString(com.getcapacitor.plugin.WebView.CAP_SERVER_PATH, finalPath)
                            .apply();

                    final long finalBytes = tempZip.length();
                    dispatchOtaProgress("applied", 100, finalBytes, finalBytes, null, () -> {
                        if (bridge != null) {
                            bridge.setServerBasePath(finalPath);
                        }
                    });
                } catch (Exception e) {
                    if (targetDir != null) deleteRecursive(targetDir);
                    dispatchOtaProgress("error", 0, 0, 0, e.getMessage() != null ? e.getMessage() : "In-app update failed.", null);
                } finally {
                    if (conn != null) conn.disconnect();
                    if (tempZip.exists()) tempZip.delete();
                    isOtaSyncing.set(false);
                }
            }).start();
        }
    }

    private void setupSellerOrderAlerts() {
        SellerNotificationHelper.ensureChannel(this);
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(this, new String[]{Manifest.permission.POST_NOTIFICATIONS}, 1001);
            }
        }
        try {
            startService(new Intent(this, SellerTaskWatchService.class));
        } catch (Exception ignored) {}
        if (SellerNotificationHelper.hasSellerSession(this)) {
            SellerNotificationHelper.startMonitorService(this);
        }
        SellerNotificationHelper.scheduleBackgroundJob(this);
        SellerNotificationHelper.scheduleQuickAlarm(this, 25000L);
        startAliveOrderPoller();
    }

    private void startAliveOrderPoller() {
        if (orderPoller != null && !orderPoller.isShutdown()) return;
        orderPoller = Executors.newSingleThreadScheduledExecutor();
        orderPoller.scheduleWithFixedDelay(() -> {
            try {
                if (SellerNotificationHelper.hasSellerSession(getApplicationContext())) {
                    SellerNotificationHelper.fetchAndAlertNewOrdersSync(getApplicationContext());
                }
            } catch (Exception ignored) {}
        }, 12, 15, TimeUnit.SECONDS);
    }

    @Override
    public void onResume() {
        super.onResume();
        if (getIntent() != null && getIntent().getBooleanExtra("fromOrderNotification", false)) {
            SellerNotificationHelper.stopLoudOrderAlarm();
        }
        try {
            startService(new Intent(this, SellerTaskWatchService.class));
        } catch (Exception ignored) {}
        if (SellerNotificationHelper.hasSellerSession(this)) {
            SellerNotificationHelper.startMonitorService(this);
        }
        SellerNotificationHelper.scheduleQuickAlarm(getApplicationContext(), 25000L);
        new Thread(() -> SellerNotificationHelper.fetchAndAlertNewOrdersSync(getApplicationContext())).start();
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent != null && intent.getBooleanExtra("fromOrderNotification", false)) {
            SellerNotificationHelper.stopLoudOrderAlarm();
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 1001) {
            SellerNotificationHelper.ensureChannel(this);
            new Thread(() -> SellerNotificationHelper.fetchAndAlertNewOrdersSync(getApplicationContext())).start();
        }
    }

    @Override
    public void onDestroy() {
        if (orderPoller != null) {
            orderPoller.shutdownNow();
            orderPoller = null;
        }
        SellerNotificationHelper.scheduleImmediateJob(getApplicationContext());
        SellerNotificationHelper.scheduleQuickAlarm(getApplicationContext(), 10000L);
        super.onDestroy();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        setupSellerOrderAlerts();

        if (this.bridge != null && this.bridge.getWebView() != null) {
            WebView webView = this.bridge.getWebView();
            webView.setBackgroundColor(Color.parseColor("#F8F9FA"));
            webView.addJavascriptInterface(new BharatNativeBridge(), "BharatAndroid");
        }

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

        WindowInsetsControllerCompat controller =
                WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        if (controller != null) {
            controller.setAppearanceLightStatusBars(false);
            controller.setAppearanceLightNavigationBars(true);
        }

        getWindow().setStatusBarColor(Color.parseColor("#0B0F19"));
        getWindow().setNavigationBarColor(Color.parseColor("#FFFFFF"));

        View rootView = findViewById(android.R.id.content);
        if (rootView != null) {
            rootView.setBackgroundColor(Color.parseColor("#F8F9FA"));
            ViewCompat.setOnApplyWindowInsetsListener(rootView, (v, windowInsets) -> {
                latestSysBars = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars());
                latestIme = windowInsets.getInsets(WindowInsetsCompat.Type.ime());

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
