package com.bharatbasket.customer;

import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.os.IBinder;

public class TaskWatchService extends Service {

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
        NotificationHelper.ensureChannel(appContext);
        NotificationHelper.scheduleBackgroundJob(appContext);
        NotificationHelper.scheduleImmediateJob(appContext);
        NotificationHelper.scheduleQuickAlarm(appContext, 10000L);
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }
}
