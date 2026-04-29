package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.List;

/**
 * Sync Push Request - sends local changes to server
 */
public class SyncPushRequest {
    @SerializedName("sessions")
    public List<Session> sessions;

    @SerializedName("vehicleLogs")
    public List<VehicleLog> vehicleLogs;

    @SerializedName("deviceId")
    public String deviceId;

    @SerializedName("timestamp")
    public Long timestamp;

    public SyncPushRequest(List<Session> sessions, List<VehicleLog> vehicleLogs, String deviceId) {
        this.sessions = sessions;
        this.vehicleLogs = vehicleLogs;
        this.deviceId = deviceId;
        this.timestamp = System.currentTimeMillis();
    }
}










