package com.bharatbasket.customer;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public final class NotificationHelper {

    public static final String CHANNEL_ID = "bharatbasket_broadcast";
    private static final String PREFS_NAME = "bb_notif_prefs";
    private static final String KEY_SEEN_IDS = "seen_notif_ids";

    private NotificationHelper() {}

    public static void ensureChannel(Context context) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationManager manager = context.getSystemService(NotificationManager.class);
            if (manager == null) return;
            if (manager.getNotificationChannel(CHANNEL_ID) == null) {
                NotificationChannel channel = new NotificationChannel(
                        CHANNEL_ID,
                        "Offers & Store Updates",
                        NotificationManager.IMPORTANCE_HIGH
                );
                channel.setDescription("Flash sales, discounts & instant alerts from BharatBasket");
                channel.enableLights(true);
                channel.setLightColor(Color.parseColor("#0C831F"));
                channel.enableVibration(true);
                manager.createNotificationChannel(channel);
            }
        }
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

    public static void showBroadcastNotification(Context context, String id, String title, String body, String tag) {
        if (context == null || title == null || title.trim().isEmpty()) return;
        String safeId = (id != null && !id.trim().isEmpty()) ? id.trim() : String.valueOf((title + body).hashCode());

        if (hasSeen(context, safeId)) {
            return;
        }
        markSeen(context, safeId);

        ensureChannel(context);

        if (Build.VERSION.SDK_INT >= 33) {
            if (ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) {
                return;
            }
        }

        Intent launchIntent = new Intent(context, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        launchIntent.putExtra("fromNotification", true);

        int flags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            flags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent pendingIntent = PendingIntent.getActivity(context, safeId.hashCode(), launchIntent, flags);

        Bitmap largeIcon = BitmapFactory.decodeResource(context.getResources(), R.mipmap.ic_launcher);

        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_bharat)
                .setColor(Color.parseColor("#0C831F"))
                .setContentTitle(title.trim())
                .setContentText(body != null ? body.trim() : "")
                .setStyle(new NotificationCompat.BigTextStyle().bigText(body != null ? body.trim() : ""))
                .setSubText(tag != null && !tag.trim().isEmpty() ? tag.trim() : "BharatBasket")
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setDefaults(NotificationCompat.DEFAULT_ALL)
                .setAutoCancel(true)
                .setContentIntent(pendingIntent);

        if (largeIcon != null) {
            builder.setLargeIcon(largeIcon);
        }

        try {
            NotificationManagerCompat.from(context).notify(Math.abs(safeId.hashCode()), builder.build());
        } catch (SecurityException ignored) {}
    }
}
