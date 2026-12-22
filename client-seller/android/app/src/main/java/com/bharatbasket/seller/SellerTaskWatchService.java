package com.bharatbasket.seller;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.IBinder;

public class SellerTaskWatchService extends Service {

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_NOT_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        Context appContext = getApplicationContext();
        SellerNotificationHelper.ensureChannel(appContext);
        if (SellerNotificationHelper.hasSellerSession(appContext)) {
            SellerNotificationHelper.startMonitorService(appContext);
            SellerNotificationHelper.scheduleBackgroundJob(appContext);
            SellerNotificationHelper.scheduleImmediateJob(appContext);
            SellerNotificationHelper.scheduleQuickAlarm(appContext, 6000L);
        }
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }
}
