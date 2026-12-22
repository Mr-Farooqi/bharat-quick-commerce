package com.bharatbasket.seller;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.res.AssetFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import java.io.BufferedReader;
import java.io.File;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public final class SellerNotificationHelper {

    public static final String CHANNEL_ID = "bharatbasket_seller_orders_v1";
    public static final String MONITOR_CHANNEL_ID = "bharatbasket_seller_monitor_v1";
    private static final String PREFS_NAME = "bb_seller_notif_prefs";
    private static final String KEY_SEEN_ORDER_IDS = "seen_order_ids";
    private static final String KEY_SELLER_TOKEN = "seller_token";
    private static final String KEY_SHOP_ID = "seller_shop_id";
    private static final String KEY_SESSION_START_MS = "seller_session_start_ms";
    private static final String ORDERS_ENDPOINT = "https://bharat-backend-ccd0.onrender.com/api/seller/orders?status=placed";

    private static final Object FETCH_LOCK = new Object();
    private static MediaPlayer activePlayer = null;
    private static PowerManager.WakeLock activeWakeLock = null;
    private static final Handler mainHandler = new Handler(Looper.getMainLooper());
    private static final Runnable stopAlarmRunnable = SellerNotificationHelper::stopLoudOrderAlarm;

    private SellerNotificationHelper() {}

    public static void saveSellerSession(Context context, String token, String shopId) {
        if (context == null) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String prevToken = prefs.getString(KEY_SELLER_TOKEN, "");
        SharedPreferences.Editor editor = prefs.edit();
        editor.putString(KEY_SELLER_TOKEN, token != null ? token.trim() : "");
        editor.putString(KEY_SHOP_ID, shopId != null ? shopId.trim() : "");
        if (prevToken == null || !prevToken.equals(token != null ? token.trim() : "")
                || prefs.getLong(KEY_SESSION_START_MS, 0L) <= 0L) {
            editor.putLong(KEY_SESSION_START_MS, System.currentTimeMillis());
        }
        editor.apply();
    }

    public static void clearSellerSession(Context context) {
        if (context == null) return;
        context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .edit()
                .remove(KEY_SELLER_TOKEN)
                .remove(KEY_SHOP_ID)
                .remove(KEY_SESSION_START_MS)
                .apply();
        stopLoudOrderAlarm();
    }

    public static boolean hasSellerSession(Context context) {
        if (context == null) return false;
        String token = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                .getString(KEY_SELLER_TOKEN, "");
        return token != null && !token.trim().isEmpty();
    }

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager == null) return;
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "New Store Orders (Loud Alarm)",
                        NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Loud buzzer & lockscreen notifications when a customer places an order.");
                channel.enableLights(true);
                channel.setLightColor(Color.parseColor("#10B981"));
                channel.enableVibration(true);
                channel.setVibrationPattern(new long[]{0, 500, 250, 500, 250, 500});
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                channel.setBypassDnd(true);

                Uri soundUri = Uri.parse("android.resource://" + context.getPackageName() + "/" + R.raw.order_alert_beep);
                AudioAttributes audioAttrs = new AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_ALARM)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build();
                channel.setSound(soundUri, audioAttrs);
                manager.createNotificationChannel(channel);
            }
            if (manager.getNotificationChannel(MONITOR_CHANNEL_ID) == null) {
                NotificationChannel monitorChannel = new NotificationChannel(
                        MONITOR_CHANNEL_ID,
                        "Live Order Listener (Background)",
                        NotificationManager.IMPORTANCE_LOW
                );
                monitorChannel.setDescription("Keeps BharatBasket Seller listening for new orders even when closed or locked.");
                monitorChannel.setSound(null, null);
                monitorChannel.enableVibration(false);
                monitorChannel.setShowBadge(false);
                manager.createNotificationChannel(monitorChannel);
            }
        }
    }

    public static void startMonitorService(Context context) {
        if (context == null || !hasSellerSession(context)) return;
        Context appContext = context.getApplicationContext();
        ensureChannel(appContext);
        try {
            Intent serviceIntent = new Intent(appContext, SellerOrderMonitorService.class);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                appContext.startForegroundService(serviceIntent);
            } else {
                appContext.startService(serviceIntent);
            }
        } catch (Exception ignored) {}
    }

    public static void stopMonitorService(Context context) {
        if (context == null) return;
        try {
            context.getApplicationContext().stopService(new Intent(context.getApplicationContext(), SellerOrderMonitorService.class));
        } catch (Exception ignored) {}
    }

    public static boolean isBatteryOptimizationIgnored(Context context) {
        if (context == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return true;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            return pm == null || pm.isIgnoringBatteryOptimizations(context.getPackageName());
        } catch (Exception ignored) {
            return true;
        }
    }

    public static boolean areNotificationsEnabled(Context context) {
        if (context == null) return false;
        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                return false;
            }
        }
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }

    public static synchronized boolean hasSeenOrder(Context context, String orderId) {
        if (orderId == null || orderId.isEmpty()) return false;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_SEEN_ORDER_IDS, "");
        if (raw == null || raw.isEmpty()) return false;
        return Arrays.asList(raw.split(",")).contains(orderId);
    }

    public static synchronized void markOrderSeen(Context context, String orderId) {
        if (context == null || orderId == null || orderId.isEmpty()) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_SEEN_ORDER_IDS, "");
        List<String> list = new ArrayList<>();
        if (raw != null && !raw.isEmpty()) {
            for (String s : raw.split(",")) {
                if (!s.isEmpty() && !s.equals(orderId)) {
                    list.add(s);
                }
            }
        }
        list.add(0, orderId);
        while (list.size() > 60) {
            list.remove(list.size() - 1);
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(list.get(i));
        }
        prefs.edit().putString(KEY_SEEN_ORDER_IDS, sb.toString()).apply();
    }

    private static Bitmap getAppLargeIcon(Context context) {
        try {
            File customIcon = new File(context.getFilesDir(), "custom_notif_logo.png");
            if (customIcon.exists() && customIcon.length() > 0) {
                Bitmap customBmp = BitmapFactory.decodeFile(customIcon.getAbsolutePath());
                if (customBmp != null) return customBmp;
            }
            Drawable drawable = context.getPackageManager().getApplicationIcon(context.getPackageName());
            if (drawable instanceof BitmapDrawable && ((BitmapDrawable) drawable).getBitmap() != null) {
                return ((BitmapDrawable) drawable).getBitmap();
            }
            int w = Math.max(96, drawable.getIntrinsicWidth());
            int h = Math.max(96, drawable.getIntrinsicHeight());
            Bitmap bitmap = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            Canvas canvas = new Canvas(bitmap);
            drawable.setBounds(0, 0, canvas.getWidth(), canvas.getHeight());
            drawable.draw(canvas);
            return bitmap;
        } catch (Exception ignored) {
            return null;
        }
    }

    public static void playLoudOrderAlarm(final Context context) {
        if (context == null) return;
        try {
            PowerManager pm = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (pm != null) {
                if (activeWakeLock == null) {
                    activeWakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "bharatbasket:order_alarm_lock");
                    activeWakeLock.setReferenceCounted(false);
                }
                activeWakeLock.acquire(10000L);
            }
        } catch (Exception ignored) {}
        mainHandler.post(() -> {
            stopLoudOrderAlarmInternal();
            try {
                Vibrator vibrator = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    VibratorManager vm = (VibratorManager) context.getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                    if (vm != null) vibrator = vm.getDefaultVibrator();
                } else {
                    vibrator = (Vibrator) context.getSystemService(Context.VIBRATOR_SERVICE);
                }
                if (vibrator != null && vibrator.hasVibrator()) {
                    long[] pattern = new long[]{0, 450, 200, 450, 200, 500};
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vibrator.vibrate(VibrationEffect.createWaveform(pattern, -1));
                    } else {
                        vibrator.vibrate(pattern, -1);
                    }
                }
            } catch (Exception ignored) {}

            try {
                MediaPlayer mp = new MediaPlayer();
                mp.setAudioAttributes(
                        new AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_ALARM)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build()
                );
                AssetFileDescriptor afd = context.getResources().openRawResourceFd(R.raw.order_alert_beep);
                if (afd != null) {
                    mp.setDataSource(afd.getFileDescriptor(), afd.getStartOffset(), afd.getLength());
                    afd.close();
                }
                mp.setLooping(true);
                mp.setVolume(1.0f, 1.0f);
                mp.prepare();
                mp.start();
                activePlayer = mp;

                mainHandler.removeCallbacks(stopAlarmRunnable);
                mainHandler.postDelayed(stopAlarmRunnable, 8500L);
            } catch (Exception ignored) {}
        });
    }

    private static void stopLoudOrderAlarmInternal() {
        mainHandler.removeCallbacks(stopAlarmRunnable);
        if (activePlayer != null) {
            try {
                if (activePlayer.isPlaying()) {
                    activePlayer.stop();
                }
            } catch (Exception ignored) {}
            try {
                activePlayer.release();
            } catch (Exception ignored) {}
            activePlayer = null;
        }
        try {
            if (activeWakeLock != null && activeWakeLock.isHeld()) {
                activeWakeLock.release();
            }
        } catch (Exception ignored) {}
    }

    public static void stopLoudOrderAlarm() {
        mainHandler.post(SellerNotificationHelper::stopLoudOrderAlarmInternal);
    }

    public static boolean showOrderAlertNotification(
            Context context,
            String orderId,
            String orderNumber,
            String customerName,
            String totalAmount,
            int itemsCount,
            boolean forceShow
    ) {
        if (context == null) return false;
        String safeId = (orderId != null && !orderId.trim().isEmpty())
                ? orderId.trim()
                : String.valueOf(System.currentTimeMillis());

        if (!forceShow && hasSeenOrder(context, safeId)) {
            return true;
        }

        ensureChannel(context);
        if (!forceShow) {
            markOrderSeen(context, safeId);
        }

        // Always ring loud alarm sound + vibration immediately even on locked phone
        playLoudOrderAlarm(context);

        if (!areNotificationsEnabled(context)) {
            return false;
        }

        String safeOrderNo = (orderNumber != null && !orderNumber.trim().isEmpty()) ? orderNumber.trim() : "NEW";
        String safeCust = (customerName != null && !customerName.trim().isEmpty()) ? customerName.trim() : "Customer";
        String safeAmt = (totalAmount != null && !totalAmount.trim().isEmpty()) ? totalAmount.trim() : "0";
        String title = "New Order #" + safeOrderNo + " Received!";
        String body = safeCust + " placed an order of ₹" + safeAmt + " (" + Math.max(1, itemsCount) + " items). Tap to Accept & Pack!";

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        launchIntent.putExtra("fromOrderNotification", true);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(context, safeId.hashCode(), launchIntent, flags);
        Uri soundUri = Uri.parse("android.resource://" + context.getPackageName() + "/" + R.raw.order_alert_beep);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_bharat)
                .setColor(Color.parseColor("#048D28"))
                .setContentTitle(title)
                .setContentText(body)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
                .setSubText("New Order Alert")
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setSound(soundUri)
                .setVibrate(new long[]{0, 500, 250, 500, 250, 500})
                .setAutoCancel(true)
                .setContentIntent(pendingIntent);

        Bitmap largeIcon = getAppLargeIcon(context);
        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon);
        }

        int notifId = (safeId.hashCode() & 0x7FFFFFFF);
        if (notifId == 0) notifId = 3001;

        try {
            NotificationManagerCompat.from(context).notify(notifId, builder.build());
            return true;
        } catch (SecurityException ignored) {
            return false;
        }
    }

    public static void scheduleBackgroundJob(Context context) {
        if (context == null) return;
        try {
            JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null || scheduler.getPendingJob(30261) != null) return;
            JobInfo.Builder builder = new JobInfo.Builder(30261, new ComponentName(context, SellerOrderPollJobService.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setPersisted(true);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                builder.setPeriodic(15 * 60 * 1000L, 5 * 60 * 1000L);
            } else {
                builder.setPeriodic(15 * 60 * 1000L);
            }
            scheduler.schedule(builder.build());
        } catch (Exception ignored) {}
    }

    public static void scheduleImmediateJob(Context context) {
        if (context == null) return;
        try {
            JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
            if (scheduler == null) return;
            JobInfo.Builder builder = new JobInfo.Builder(30262, new ComponentName(context, SellerOrderPollJobService.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setMinimumLatency(3000L)
                    .setOverrideDeadline(12000L);
            scheduler.schedule(builder.build());
        } catch (Exception ignored) {}
    }

    public static void scheduleQuickAlarm(Context context, long delayMs) {
        if (context == null) return;
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) return;
            Intent intent = new Intent(context, SellerOrderAlarmReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingIntent = PendingIntent.getBroadcast(context, 30263, intent, flags);
            long triggerAt = SystemClock.elapsedRealtime() + Math.max(5000L, delayMs);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pendingIntent);
            } else {
                alarmManager.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pendingIntent);
            }
        } catch (Exception ignored) {}
    }

    public static boolean fetchAndAlertNewOrdersSync(Context context) {
        return fetchAndAlertNewOrdersSync(context, 15000, 25000);
    }

    public static boolean fetchAndAlertNewOrdersSync(Context context, int connectTimeoutMs, int readTimeoutMs) {
        if (context == null) return false;
        synchronized (FETCH_LOCK) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            String token = prefs.getString(KEY_SELLER_TOKEN, "");
            if (token == null || token.trim().isEmpty()) {
                return true;
            }
            long sessionStartMs = prefs.getLong(KEY_SESSION_START_MS, 0L);
            long cutoffMs = sessionStartMs > 0
                    ? (sessionStartMs - 120000L)
                    : (System.currentTimeMillis() - 2L * 60L * 60L * 1000L);

            ensureChannel(context);

            HttpURLConnection conn = null;
            try {
                URL url = new URL(ORDERS_ENDPOINT);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(connectTimeoutMs);
                conn.setReadTimeout(readTimeoutMs);
                conn.setRequestProperty("Authorization", "Bearer " + token.trim());
                conn.setRequestProperty("User-Agent", "BharatBasket-Seller-Android-Worker");

                int code = conn.getResponseCode();
                if (code >= 200 && code < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
                        String line;
                        while ((line = reader.readLine()) != null) {
                            sb.append(line);
                        }
                    }

                    JSONObject json = new JSONObject(sb.toString());
                    JSONArray arr = json.optJSONArray("orders");
                    if (arr != null && arr.length() > 0) {
                        boolean alertedThisCycle = false;
                        for (int i = 0; i < arr.length(); i++) {
                            JSONObject o = arr.optJSONObject(i);
                            if (o == null) continue;
                            String id = o.optString("_id", "");
                            if (id.isEmpty() || hasSeenOrder(context, id)) continue;

                            long createdAtMs = o.optLong("createdAtMs", 0L);
                            if (createdAtMs > 0 && createdAtMs < cutoffMs) {
                                markOrderSeen(context, id);
                                continue;
                            }

                            if (!alertedThisCycle) {
                                String orderNum = o.optString("orderNumber", "NEW");
                                JSONObject custObj = o.optJSONObject("customer");
                                String custName = custObj != null ? custObj.optString("name", "Customer") : "Customer";
                                String totalAmt = String.valueOf(o.opt("totalAmount"));
                                int itemsCount = o.optInt("itemsCount", 1);
                                showOrderAlertNotification(context, id, orderNum, custName, totalAmt, itemsCount, false);
                                alertedThisCycle = true;
                            } else {
                                markOrderSeen(context, id);
                            }
                        }
                    }
                    return true;
                }
                return code == 401 || code == 403;
            } catch (Exception ignored) {
                return false;
            } finally {
                if (conn != null) conn.disconnect();
            }
        }
    }
}
