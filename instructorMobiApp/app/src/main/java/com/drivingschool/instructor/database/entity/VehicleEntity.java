package com.drivingschool.instructor.database/entity;

import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.Index;
import androidx.room.PrimaryKey;

import java.util.Date;

/**
 * Vehicle Entity - cached vehicle data
 */
@Entity(
        tableName = "vehicles",
        indices = {@Index("code")}
)
public class VehicleEntity {
    @PrimaryKey(autoGenerate = false)
    @ColumnInfo(name = "id")
    public String id;

    @ColumnInfo(name = "code")
    public String code; // e.g., CODE8, CODE10

    @ColumnInfo(name = "plate_number")
    public String plateNumber;

    @ColumnInfo(name = "current_odometer")
    public Double currentOdometer;

    @ColumnInfo(name = "notes")
    public String notes;

    @ColumnInfo(name = "make")
    public String make;

    @ColumnInfo(name = "model")
    public String model;

    @ColumnInfo(name = "year")
    public Integer year;

    @ColumnInfo(name = "status")
    public String status; // Active, Maintenance, Inactive

    @ColumnInfo(name = "created_at")
    public Date createdAt;

    @ColumnInfo(name = "updated_at")
    public Date updatedAt;

    @ColumnInfo(name = "last_synced")
    public Date lastSynced;

    public VehicleEntity() {
        this.status = "Active";
        this.currentOdometer = 0.0;
    }

    public String getDisplayName() {
        return String.format("%s (%s)", plateNumber != null ? plateNumber : "Unknown", code != null ? code : "");
    }
}


