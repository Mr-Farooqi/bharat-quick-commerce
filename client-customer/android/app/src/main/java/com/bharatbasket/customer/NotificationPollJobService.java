package com.bharatbasket.customer;

import android.app.job.JobParameters;
import android.app.job.JobService;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

public class NotificationPollJobService extends JobService {

    private static final String NOTIF_ENDPOINT = "https://bharat-backend-ccd0.onrender.com/api/customer/notifications?limit=3";

    @Override
    public boolean onStartJob(final JobParameters params) {
        new Thread(() -> {
            HttpURLConnection conn = null;
            try {
                URL url = new URL(NOTIF_ENDPOINT);
                conn = (HttpURLConnection) url.openConnection();
                conn.setRequestMethod("GET");
                conn.setConnectTimeout(10000);
                conn.setReadTimeout(12000);
                conn.setRequestProperty("User-Agent", "BharatBasket-Customer-Android-Worker");

                int code = conn.getResponseCode();
                if (code >= 200 && code < 300) {
                    StringBuilder sb = new StringBuilder();
                    try (BufferedReader reader = new BufferedReader(new InputStreamReader(conn.getInputStream()))) {
                        String line;
                        while ((line = reader.readLine()) != null) {
                            sb.append(line);
                        }
                    }

                    JSONObject json = new JSONObject(sb.toString());
                    JSONArray arr = json.optJSONArray("notifications");
                    if (arr != null && arr.length() > 0) {
                        // Show newest unseen notification(s) up to 2 so user isn't flooded on fresh install
                        int shown = 0;
                        for (int i = 0; i < arr.length() && shown < 2; i++) {
                            JSONObject n = arr.optJSONObject(i);
                            if (n == null) continue;
                            String id = n.optString("_id", "");
                            String title = n.optString("title", "");
                            String body = n.optString("body", "");
                            String tag = n.optString("tag", "BharatBasket");
                            if (!id.isEmpty() && !title.isEmpty() && !NotificationHelper.hasSeen(getApplicationContext(), id)) {
                                NotificationHelper.showBroadcastNotification(getApplicationContext(), id, title, body, tag);
                                shown++;
                            }
                        }
                    }
                }
            } catch (Exception ignored) {
            } finally {
                if (conn != null) conn.disconnect();
                jobFinished(params, false);
            }
        }).start();

        return true; // Async thread will call jobFinished
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        return false;
    }
}
