package com.bharatbasket.customer;

import android.app.job.JobParameters;
import android.app.job.JobService;

public class NotificationPollJobService extends JobService {

    @Override
    public boolean onStartJob(final JobParameters params) {
        new Thread(() -> {
            try {
                NotificationHelper.fetchAndPostUnseenSync(getApplicationContext());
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
