package com.bharatbasket.customer;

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
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.drawable.BitmapDrawable;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.os.SystemClock;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONObject;

public final class NotificationHelper {

    public static final String CHANNEL_ID = "bharatbasket_broadcast_v2";
    private static final String PREFS_NAME = "bb_notif_prefs";
    private static final String KEY_SEEN_IDS = "seen_notif_ids";
    private static final String NOTIF_ENDPOINT = "https://bharat-backend-ccd0.onrender.com/api/customer/notifications?limit=3";

    private NotificationHelper() {}

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager == null) return;
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "BharatBasket Alerts & Offers",
                        NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Flash sales, discounts & instant alerts from BharatBasket");
                channel.enableLights(true);
                channel.setLightColor(Color.parseColor("#0C831F"));
                channel.enableVibration(true);
                channel.setShowBadge(true);
                channel.setLockscreenVisibility(Notification.VISIBILITY_PUBLIC);
                manager.createNotificationChannel(channel);
            }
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

    public static synchronized boolean hasSeen(Context context, String notifId) {
        if (notifId == null || notifId.trim().isEmpty()) return false;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_SEEN_IDS, "");
        if (raw.isEmpty()) return false;
        List<String> ids = Arrays.asList(raw.split(","));
        return ids.contains(notifId.trim());
    }

    public static synchronized void markSeen(Context context, String notifId) {
        if (notifId == null || notifId.trim().isEmpty()) return;
        SharedPreferences prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        String raw = prefs.getString(KEY_SEEN_IDS, "");
        List<String> list = new ArrayList<>();
        if (!raw.isEmpty()) {
            for (String s : raw.split(",")) {
                if (!s.trim().isEmpty() && !s.trim().equals(notifId.trim())) {
                    list.add(s.trim());
                }
            }
        }
        list.add(0, notifId.trim());
        while (list.size() > 30) {
            list.remove(list.size() - 1);
        }
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < list.size(); i++) {
            if (i > 0) sb.append(',');
            sb.append(list.get(i));
        }
        prefs.edit().putString(KEY_SEEN_IDS, sb.toString()).apply();
    }

    private static Bitmap getAppLargeIcon(Context context) {
        try {
            java.io.File customIcon = new java.io.File(context.getFilesDir(), "custom_notif_logo.png");
            if (customIcon.exists() && customIcon.length() > 0) {
                Bitmap customBmp = BitmapFactory.decodeFile(customIcon.getAbsolutePath());
                if (customBmp != null) {
                    return customBmp;
                }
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

    public static boolean showBroadcastNotification(Context context, String id, String title, String body, String tag) {
        return showBroadcastNotification(context, id, title, body, tag, false);
    }

    public static boolean showBroadcastNotification(Context context, String id, String title, String body, String tag, boolean forceShow) {
        if (context == null || title == null || title.trim().isEmpty()) return false;
        String safeId = (id != null && !id.trim().isEmpty()) ? id.trim() : String.valueOf((title + body).hashCode());

        if (!forceShow && hasSeen(context, safeId)) {
            return true;
        }

        ensureChannel(context);
        if (!areNotificationsEnabled(context)) {
            return false;
        }

        if (!forceShow) {
            markSeen(context, safeId);
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        launchIntent.putExtra("fromNotification", true);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(context, safeId.hashCode(), launchIntent, flags);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_bharat)
                .setColor(Color.parseColor("#0C831F"))
                .setContentTitle(title.trim())
                .setContentText(body != null ? body.trim() : "")
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body.trim() : ""))
                .setSubText(tag != null && !tag.trim().isEmpty() ? tag.trim() : "BharatBasket")
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent);

        Bitmap largeIcon = getAppLargeIcon(context);
        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon);
        }

        int notifId = (safeId.hashCode() & 0x7FFFFFFF);
        if (notifId == 0) notifId = 1001;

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
            if (scheduler == null || scheduler.getPendingJob(20261) != null) return;
            JobInfo.Builder builder = new JobInfo.Builder(20261, new ComponentName(context, NotificationPollJobService.class))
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
            JobInfo.Builder builder = new JobInfo.Builder(20262, new ComponentName(context, NotificationPollJobService.class))
                    .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                    .setMinimumLatency(3000L)
                    .setOverrideDeadline(15000L);
            scheduler.schedule(builder.build());
        } catch (Exception ignored) {}
    }

    public static void scheduleQuickAlarm(Context context, long delayMs) {
        if (context == null) return;
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) return;
            Intent intent = new Intent(context, NotificationAlarmReceiver.class);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                flags |= PendingIntent.FLAG_IMMUTABLE;
            }
            PendingIntent pendingIntent = PendingIntent.getBroadcast(context, 20263, intent, flags);
            long triggerAt = SystemClock.elapsedRealtime() + Math.max(5000L, delayMs);
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pendingIntent);
            } else {
                alarmManager.set(AlarmManager.ELAPSED_REALTIME_WAKEUP, triggerAt, pendingIntent);
            }
        } catch (Exception ignored) {}
    }

    public static void fetchAndPostUnseenSync(Context context) {
        fetchAndPostUnseenSync(context, 15000, 25000);
    }

    public static boolean fetchAndPostUnseenSync(Context context, int connectTimeoutMs, int readTimeoutMs) {
        if (context == null) return false;
        ensureChannel(context);
        long installedUpdateTime = 0L;
        try {
            PackageInfo pkgInfo = context.getPackageManager().getPackageInfo(context.getPackageName(), 0);
            if (pkgInfo != null) {
                installedUpdateTime = pkgInfo.lastUpdateTime;
            }
        } catch (Exception ignored) {}

        HttpURLConnection conn = null;
        try {
            URL url = new URL(NOTIF_ENDPOINT);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod("GET");
            conn.setConnectTimeout(connectTimeoutMs);
            conn.setReadTimeout(readTimeoutMs);
            conn.setRequestProperty("User-Agent", "BharatBasket-Customer-Android-Worker");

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
                JSONArray arr = json.optJSONArray("notifications");
                if (arr != null && arr.length() > 0) {
                    int shown = 0;
                    for (int i = 0; i < arr.length() && shown < 2; i++) {
                        JSONObject n = arr.optJSONObject(i);
                        if (n == null) continue;
                        String id = n.optString("_id", "");
                        String title = n.optString("title", "");
                        String body = n.optString("body", "");
                        String tag = n.optString("tag", "BharatBasket");
                        long createdAtMs = n.optLong("createdAtMs", 0L);
                        if (!id.isEmpty() && "App Update".equalsIgnoreCase(tag)
                                && installedUpdateTime > 0 && createdAtMs > 0
                                && installedUpdateTime >= (createdAtMs - 10000L)) {
                            markSeen(context, id);
                            continue;
                        }
                        if (!id.isEmpty() && !title.isEmpty() && !hasSeen(context, id)) {
                            showBroadcastNotification(context, id, title, body, tag);
                            shown++;
                        }
                    }
                }
                return true;
            }
            return false;
        } catch (Exception ignored) {
            return false;
        } finally {
            if (conn != null) conn.disconnect();
        }
    }
}
