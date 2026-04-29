package com.drivingschool.instructor;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.os.Build;
import android.util.Log;

import androidx.work.Constraints;
import androidx.work.ExistingPeriodicWorkPolicy;
import androidx.work.NetworkType;
import androidx.work.PeriodicWorkRequest;
import androidx.work.WorkManager;

import com.drivingschool.instructor.database.AppDatabase;
import com.drivingschool.instructor.network.ApiClient;
import com.drivingschool.instructor.utils.PreferenceManager;
import com.drivingschool.instructor.worker.SyncWorker;

import java.util.concurrent.TimeUnit;

/**
 * Main Application class for Instructor App
 * Initializes core services: Database, API client, Notifications, Background Sync
 */
public class InstructorApplication extends Application {
    private static final String TAG = "InstructorApp";
    public static final String CHANNEL_ID = "instructor_notifications";
    public static final String CHANNEL_NAME = "Instructor Notifications";

    private static InstructorApplication instance;
    private AppDatabase database;
    private PreferenceManager preferenceManager;

    @Override
    public void onCreate() {
        super.onCreate();
        instance = this;

        Log.d(TAG, "Initializing Instructor Application...");

        // Initialize Preference Manager
        preferenceManager = new PreferenceManager(this);

        // Initialize Database
        database = AppDatabase.getInstance(this);

        // Initialize API Client
        ApiClient.initialize(this);

        // Create Notification Channel
        createNotificationChannel();

        // Schedule periodic sync
        schedulePeriodicSync();

        Log.d(TAG, "Instructor Application initialized successfully");
    }

    public static InstructorApplication getInstance() {
        return instance;
    }

    public AppDatabase getDatabase() {
        return database;
    }

    public PreferenceManager getPreferenceManager() {
        return preferenceManager;
    }

    /**
     * Create notification channel for Android O and above
     */
    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    CHANNEL_NAME,
                    NotificationManager.IMPORTANCE_HIGH
            );
            channel.setDescription("Notifications for lesson reminders and updates");
            channel.enableVibration(true);
            channel.setShowBadge(true);

            NotificationManager notificationManager = getSystemService(NotificationManager.class);
            if (notificationManager != null) {
                notificationManager.createNotificationChannel(channel);
                Log.d(TAG, "Notification channel created");
            }
        }
    }

    /**
     * Schedule periodic background sync
     * Runs every 15 minutes when connected to network
     */
    private void schedulePeriodicSync() {
        Constraints constraints = new Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build();

        PeriodicWorkRequest syncRequest = new PeriodicWorkRequest.Builder(
                SyncWorker.class,
                15, TimeUnit.MINUTES
        )
                .setConstraints(constraints)
                .addTag("periodic_sync")
                .build();

        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
                "sync_work",
                ExistingPeriodicWorkPolicy.KEEP,
                syncRequest
        );

        Log.d(TAG, "Periodic sync scheduled (every 15 minutes)");
    }
}


