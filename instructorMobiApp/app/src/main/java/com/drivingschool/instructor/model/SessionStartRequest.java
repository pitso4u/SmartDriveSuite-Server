package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

/**
 * Session Start Request
 */
public class SessionStartRequest {
    @SerializedName("learnerId")
    public String learnerId;

    @SerializedName("instructorId")
    public String instructorId;

    @SerializedName("vehicleId")
    public String vehicleId;

    @SerializedName("startKm")
    public Double startKm;

    @SerializedName("startTime")
    public String startTime; // ISO 8601 format

    public SessionStartRequest(String learnerId, String instructorId, String vehicleId, Double startKm, String startTime) {
        this.learnerId = learnerId;
        this.instructorId = instructorId;
        this.vehicleId = vehicleId;
        this.startKm = startKm;
        this.startTime = startTime;
    }
}










