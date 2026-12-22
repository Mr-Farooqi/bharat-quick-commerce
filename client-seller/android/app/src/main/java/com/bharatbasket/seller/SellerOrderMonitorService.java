package com.bharatbasket.seller;

import android.app.Notification;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.graphics.Color;
import android.os.Build;
import android.os.IBinder;
import androidx.core.app.NotificationCompat;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

public class SellerOrderMonitorService extends Service {

    private static final int FOREGROUND_NOTIF_ID = 30270;
    private ScheduledExecutorService monitorExecutor = null;

    @Override
    public void onCreate() {
        super.onCreate();
        promoteToForeground();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        Context appContext = getApplicationContext();
        SellerNotificationHelper.ensureChannel(appContext);

        if (!SellerNotificationHelper.hasSellerSession(appContext)) {
            stopSelf();
            return START_NOT_STICKY;
        }

        promoteToForeground();
        startLoop();
        return START_STICKY;
    }

    private void promoteToForeground() {
        Context appContext = getApplicationContext();
        SellerNotificationHelper.ensureChannel(appContext);

        Intent launchIntent = new Intent(appContext, MainActivity.class);
        launchIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        int piFlags = PendingIntent.FLAG_UPDATE_CURRENT;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            piFlags |= PendingIntent.FLAG_IMMUTABLE;
        }
        PendingIntent contentIntent = PendingIntent.getActivity(appContext, 30271, launchIntent, piFlags);

        Notification notification = new NotificationCompat.Builder(appContext, SellerNotificationHelper.MONITOR_CHANNEL_ID)
                .setSmallIcon(R.drawable.ic_stat_bharat)
                .setColor(Color.parseColor("#048D28"))
                .setContentTitle("BharatBasket Seller Live Alerts Active")
                .setContentText("Listening for incoming customer orders even when closed.")
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setCategory(NotificationCompat.CATEGORY_SERVICE)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setSilent(true)
                .setContentIntent(contentIntent)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            startForeground(FOREGROUND_NOTIF_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_REMOTE_MESSAGING);
        } else {
            startForeground(FOREGROUND_NOTIF_ID, notification);
        }
    }

    private synchronized void startLoop() {
        if (monitorExecutor != null && !monitorExecutor.isShutdown()) {
            return;
        }
        monitorExecutor = Executors.newSingleThreadScheduledExecutor();
        monitorExecutor.scheduleWithFixedDelay(() -> {
            try {
                Context appContext = getApplicationContext();
                if (!SellerNotificationHelper.hasSellerSession(appContext)) {
                    stopSelf();
                    return;
                }
                SellerNotificationHelper.fetchAndAlertNewOrdersSync(appContext, 7000, 10000);
            } catch (Exception ignored) {}
        }, 1, 8, TimeUnit.SECONDS);
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        Context appContext = getApplicationContext();
        SellerNotificationHelper.ensureChannel(appContext);
        if (SellerNotificationHelper.hasSellerSession(appContext)) {
            SellerNotificationHelper.scheduleBackgroundJob(appContext);
            SellerNotificationHelper.scheduleImmediateJob(appContext);
            SellerNotificationHelper.scheduleQuickAlarm(appContext, 6000L);
        }
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public void onDestroy() {
        if (monitorExecutor != null) {
            monitorExecutor.shutdownNow();
            monitorExecutor = null;
        }
        Context appContext = getApplicationContext();
        if (SellerNotificationHelper.hasSellerSession(appContext)) {
            SellerNotificationHelper.scheduleImmediateJob(appContext);
            SellerNotificationHelper.scheduleQuickAlarm(appContext, 6000L);
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
