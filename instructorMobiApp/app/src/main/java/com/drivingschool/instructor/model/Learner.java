package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.Date;

/**
 * Learner model
 */
public class Learner {
    @SerializedName("learner_id")
    public String id;

    @SerializedName("full_name")
    public String name;

    @SerializedName("phone_number")
    public String phone;

    @SerializedName("email_address")
    public String email;

    @SerializedName("qr_code")
    public String qrCode;

    @SerializedName("package_id")
    public String packageId;

    @SerializedName("total_hours")
    public Double totalHours;

    @SerializedName("total_km")
    public Double totalKm;

    @SerializedName("is_active")
    public boolean isActive;

    @SerializedName("created_at")
    public Date createdAt;

    @SerializedName("updated_at")
    public Date updatedAt;

    public Learner() {
    }

    public String getDisplayName() {
        return name != null ? name : "Unknown Learner";
    }
}










