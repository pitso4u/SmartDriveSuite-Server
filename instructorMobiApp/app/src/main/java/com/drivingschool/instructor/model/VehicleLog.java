package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

import java.util.Date;

/**
 * Vehicle Log model
 */
public class VehicleLog {
    @SerializedName("id")
    public String id;

    @SerializedName("vehicle_id")
    public String vehicleId;

    @SerializedName("instructor_id")
    public String instructorId;

    @SerializedName("timestamp")
    public Date timestamp;

    @SerializedName("reading")
    public Double odometerReading;

    @SerializedName("note")
    public String note;

    public VehicleLog() {
    }

    public VehicleLog(String vehicleId, String instructorId, Double odometerReading, String note) {
        this.vehicleId = vehicleId;
        this.instructorId = instructorId;
        this.odometerReading = odometerReading;
        this.note = note;
        this.timestamp = new Date();
    }
}










