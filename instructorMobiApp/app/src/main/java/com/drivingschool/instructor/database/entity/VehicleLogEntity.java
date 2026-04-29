package com.drivingschool.instructor.database.entity;

import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.ForeignKey;
import androidx.room.Index;
import androidx.room.PrimaryKey;

import java.util.Date;

/**
 * Vehicle Log Entity - tracks odometer readings and vehicle switches
 */
@Entity(
        tableName = "vehicle_logs",
        foreignKeys = {
                @ForeignKey(
                        entity = VehicleEntity.class,
                        parentColumns = "id",
                        childColumns = "vehicle_id",
                        onDelete = ForeignKey.CASCADE
                )
        },
        indices = {@Index("vehicle_id"), @Index("instructor_id")}
)
public class VehicleLogEntity {
    @PrimaryKey(autoGenerate = false)
    @ColumnInfo(name = "id")
    public String id;

    @ColumnInfo(name = "vehicle_id")
    public String vehicleId;

    @ColumnInfo(name = "instructor_id")
    public String instructorId;

    @ColumnInfo(name = "timestamp")
    public Date timestamp;

    @ColumnInfo(name = "odometer_reading")
    public Double odometerReading;

    @ColumnInfo(name = "note")
    public String note;

    @ColumnInfo(name = "sync_status")
    public String syncStatus; // pending, synced, failed

    @ColumnInfo(name = "created_at")
    public Date createdAt;

    public VehicleLogEntity() {
        this.createdAt = new Date();
        this.syncStatus = "pending";
    }
}










