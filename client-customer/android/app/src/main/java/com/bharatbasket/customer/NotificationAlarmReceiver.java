package com.bharatbasket.customer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class NotificationAlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null) return;
        final Context appContext = context.getApplicationContext();

        NotificationHelper.ensureChannel(appContext);
        NotificationHelper.scheduleBackgroundJob(appContext);
        NotificationHelper.scheduleQuickAlarm(appContext, 45000L);

        final PendingResult pendingResult = goAsync();
        new Thread(() -> {
            try {
                boolean ok = NotificationHelper.fetchAndPostUnseenSync(appContext, 6500, 7500);
                if (!ok) {
                    NotificationHelper.scheduleImmediateJob(appContext);
                }
            } catch (Exception ignored) {
                NotificationHelper.scheduleImmediateJob(appContext);
            } finally {
                pendingResult.finish();
            }
        }).start();
    }
}
