package com.bharatbasket.seller;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class SellerBootReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null || intent == null) return;
        final String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }

        final Context appContext = context.getApplicationContext();
        final PendingResult pendingResult = goAsync();
        new Thread(() -> {
            try {
                SellerNotificationHelper.ensureChannel(appContext);
                SellerNotificationHelper.scheduleBackgroundJob(appContext);
                SellerNotificationHelper.scheduleQuickAlarm(appContext, 20000L);
                SellerNotificationHelper.fetchAndAlertNewOrdersSync(appContext, 7000, 8000);
            } catch (Exception ignored) {
            } finally {
                pendingResult.finish();
            }
        }).start();
    }
}
