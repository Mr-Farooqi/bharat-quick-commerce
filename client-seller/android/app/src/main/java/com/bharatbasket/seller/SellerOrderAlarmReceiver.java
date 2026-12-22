package com.bharatbasket.seller;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

public class SellerOrderAlarmReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(Context context, Intent intent) {
        if (context == null) return;
        final Context appContext = context.getApplicationContext();

        SellerNotificationHelper.ensureChannel(appContext);
        SellerNotificationHelper.scheduleBackgroundJob(appContext);
        SellerNotificationHelper.scheduleQuickAlarm(appContext, 25000L);

        if (!SellerNotificationHelper.hasSellerSession(appContext)) {
            return;
        }

        SellerNotificationHelper.startMonitorService(appContext);
        final PendingResult pendingResult = goAsync();
        new Thread(() -> {
            try {
                boolean ok = SellerNotificationHelper.fetchAndAlertNewOrdersSync(appContext, 6500, 7500);
                if (!ok) {
                    SellerNotificationHelper.scheduleImmediateJob(appContext);
                }
            } catch (Exception ignored) {
                SellerNotificationHelper.scheduleImmediateJob(appContext);
            } finally {
                pendingResult.finish();
            }
        }).start();
    }
}
