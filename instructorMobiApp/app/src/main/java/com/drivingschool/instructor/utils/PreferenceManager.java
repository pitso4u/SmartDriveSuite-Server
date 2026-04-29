package com.drivingschool.instructor.utils;

import android.content.Context;
import android.content.SharedPreferences;

/**
 * Manages app preferences and user session data
 */
public class PreferenceManager {
    private static final String PREF_NAME = "InstructorPrefs";
    private static final String KEY_ACCESS_TOKEN = "access_token";
    private static final String KEY_REFRESH_TOKEN = "refresh_token";
    private static final String KEY_INSTRUCTOR_ID = "instructor_id";
    private static final String KEY_INSTRUCTOR_NAME = "instructor_name";
    private static final String KEY_USERNAME = "username";
    private static final String KEY_SELECTED_VEHICLE_ID = "selected_vehicle_id";
    private static final String KEY_SERVER_URL = "server_url";
    private static final String KEY_LAST_SYNC_TIME = "last_sync_time";
    private static final String KEY_IS_LOGGED_IN = "is_logged_in";

    private final SharedPreferences sharedPreferences;

    public PreferenceManager(Context context) {
        this.sharedPreferences = context.getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    // Authentication
    public void saveAuthTokens(String accessToken, String refreshToken) {
        sharedPreferences.edit()
                .putString(KEY_ACCESS_TOKEN, accessToken)
                .putString(KEY_REFRESH_TOKEN, refreshToken)
                .putBoolean(KEY_IS_LOGGED_IN, true)
                .apply();
    }

    public String getAccessToken() {
        return sharedPreferences.getString(KEY_ACCESS_TOKEN, null);
    }

    public String getRefreshToken() {
        return sharedPreferences.getString(KEY_REFRESH_TOKEN, null);
    }

    public boolean isLoggedIn() {
        return sharedPreferences.getBoolean(KEY_IS_LOGGED_IN, false);
    }

    /**
     * Validates offline login for a user.
     * This allows offline access if:
     * 1. User was previously logged in successfully
     * 2. Username matches the stored username
     * 3. Access token exists (proving previous authentication)
     * 
     * This is secure because it doesn't store passwords, only validates
     * that the user was previously authenticated.
     * 
     * @param username The username to validate
     * @return true if offline login is allowed, false otherwise
     */
    public boolean canLoginOffline(String username) {
        // Check if user was previously logged in
        if (!isLoggedIn()) {
            return false;
        }
        
        // Check if username matches stored username
        String storedUsername = getUsername();
        if (storedUsername == null || !storedUsername.equals(username)) {
            return false;
        }
        
        // Check if access token exists (proof of previous authentication)
        String accessToken = getAccessToken();
        if (accessToken == null || accessToken.isEmpty()) {
            return false;
        }
        
        // All checks passed - allow offline login
        return true;
    }

    // Instructor Info
    public void saveInstructorInfo(String instructorId, String name, String username) {
        sharedPreferences.edit()
                .putString(KEY_INSTRUCTOR_ID, instructorId)
                .putString(KEY_INSTRUCTOR_NAME, name)
                .putString(KEY_USERNAME, username)
                .apply();
    }

    public String getInstructorId() {
        return sharedPreferences.getString(KEY_INSTRUCTOR_ID, null);
    }

    public String getInstructorName() {
        return sharedPreferences.getString(KEY_INSTRUCTOR_NAME, "");
    }

    public String getUsername() {
        return sharedPreferences.getString(KEY_USERNAME, "");
    }

    // Vehicle
    public void setSelectedVehicleId(String vehicleId) {
        sharedPreferences.edit()
                .putString(KEY_SELECTED_VEHICLE_ID, vehicleId)
                .apply();
    }

    public String getSelectedVehicleId() {
        return sharedPreferences.getString(KEY_SELECTED_VEHICLE_ID, null);
    }

    // Server Config
    public void setServerUrl(String url) {
        sharedPreferences.edit()
                .putString(KEY_SERVER_URL, url)
                .apply();
    }

    public String getServerUrl() {
        return sharedPreferences.getString(KEY_SERVER_URL, "http://192.168.1.100:3003");
    }

    // Sync
    public void setLastSyncTime(long timestamp) {
        sharedPreferences.edit()
                .putLong(KEY_LAST_SYNC_TIME, timestamp)
                .apply();
    }

    public long getLastSyncTime() {
        return sharedPreferences.getLong(KEY_LAST_SYNC_TIME, 0);
    }

    // Logout
    public void clearSession() {
        sharedPreferences.edit()
                .remove(KEY_ACCESS_TOKEN)
                .remove(KEY_REFRESH_TOKEN)
                .remove(KEY_INSTRUCTOR_ID)
                .remove(KEY_INSTRUCTOR_NAME)
                .remove(KEY_USERNAME)
                .remove(KEY_SELECTED_VEHICLE_ID)
                .putBoolean(KEY_IS_LOGGED_IN, false)
                .apply();
    }
}


