package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.List;
import java.util.Map;

/**
 * Session End Request
 */
public class SessionEndRequest {
    @SerializedName("sessionId")
    public String sessionId;

    @SerializedName("endKm")
    public Double endKm;

    @SerializedName("endTime")
    public String endTime; // ISO 8601 format

    @SerializedName("notes")
    public String notes;

    @SerializedName("activityLog")
    public List<Map<String, Object>> activityLog;

    public SessionEndRequest(String sessionId, Double endKm, String endTime, String notes, List<Map<String, Object>> activityLog) {
        this.sessionId = sessionId;
        this.endKm = endKm;
        this.endTime = endTime;
        this.notes = notes;
        this.activityLog = activityLog;
    }
}










