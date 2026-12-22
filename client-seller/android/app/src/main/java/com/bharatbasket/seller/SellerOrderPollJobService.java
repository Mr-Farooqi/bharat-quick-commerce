package com.bharatbasket.seller;

import android.app.job.JobParameters;
import android.app.job.JobService;

public class SellerOrderPollJobService extends JobService {

    @Override
    public boolean onStartJob(final JobParameters params) {
        new Thread(() -> {
            try {
                SellerNotificationHelper.startMonitorService(getApplicationContext());
                SellerNotificationHelper.fetchAndAlertNewOrdersSync(getApplicationContext());
            } finally {
                jobFinished(params, false);
            }
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }
}
