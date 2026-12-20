package com.bharatbasket.customer;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class AppBootReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) {
            return;
        }
        final String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }

        final Context appContext = context.getApplicationContext();
        final PendingResult pendingResult = goAsync();
        new Thread(() -> {
            try {
                NotificationHelper.ensureChannel(appContext);
                NotificationHelper.scheduleBackgroundJob(appContext);
                NotificationHelper.scheduleQuickAlarm(appContext, 30000L);
                NotificationHelper.fetchAndPostUnseenSync(appContext, 7000, 8000);
            } catch (Exception ignored) {
            } finally {
                pendingResult.finish();
            }
        }).start();
    }
}
