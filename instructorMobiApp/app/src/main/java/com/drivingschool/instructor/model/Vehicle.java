package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.Date;

/**
 * Vehicle model
 */
public class Vehicle {
    @SerializedName("vehicle_id")
    public String id;

    @SerializedName("vehicle_code")
    public String code;

    @SerializedName("registration_number")
    public String plateNumber;

    @SerializedName("current_km")
    public Double currentOdometer;

    @SerializedName("notes")
    public String notes;

    @SerializedName("make")
    public String make;

    @SerializedName("model")
    public String model;

    @SerializedName("year")
    public Integer year;

    @SerializedName("status")
    public String status;

    @SerializedName("created_at")
    public Date createdAt;

    @SerializedName("updated_at")
    public Date updatedAt;

    public Vehicle() {
    }

    public String getDisplayName() {
        return String.format("%s (%s)", plateNumber != null ? plateNumber : "Unknown", code != null ? code : "");
    }
}










