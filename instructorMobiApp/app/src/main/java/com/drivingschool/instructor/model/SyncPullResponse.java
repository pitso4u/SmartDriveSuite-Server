package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.List;

/**
 * Sync Pull Response - receives server changes
 */
public class SyncPullResponse {
    @SerializedName("success")
    public boolean success;

    @SerializedName("learners")
    public List<Learner> learners;

    @SerializedName("vehicles")
    public List<Vehicle> vehicles;

    @SerializedName("sessions")
    public List<Session> sessions;

    @SerializedName("timestamp")
    public Long timestamp;

    @SerializedName("message")
    public String message;

    public SyncPullResponse() {
    }
}










