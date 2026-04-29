package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * Session model - matches the spec's sessions table
 */
public class Session {
    @SerializedName("id")
    public String id;

    @SerializedName("learner_id")
    public String learnerId;

    @SerializedName("instructor_id")
    public String instructorId;

    @SerializedName("vehicle_id")
    public String vehicleId;

    @SerializedName("start_time")
    public Date startTime;

    @SerializedName("end_time")
    public Date endTime;

    @SerializedName("start_km")
    public Double startKm;

    @SerializedName("end_km")
    public Double endKm;

    @SerializedName("total_km")
    public Double totalKm;

    @SerializedName("total_time")
    public Long totalTime; // in seconds

    @SerializedName("activity_log")
    public List<Map<String, Object>> activityLog;

    @SerializedName("status")
    public String status; // started, paused, completed, cancelled

    @SerializedName("notes")
    public String notes;

    @SerializedName("created_at")
    public Date createdAt;

    @SerializedName("updated_at")
    public Date updatedAt;

    public Session() {
    }

    // Helper methods
    public boolean isActive() {
        return "started".equals(status) || "paused".equals(status);
    }

    public String getStatusDisplay() {
        switch (status) {
            case "started": return "In Progress";
            case "paused": return "Paused";
            case "completed": return "Completed";
            case "cancelled": return "Cancelled";
            default: return status;
        }
    }
}










