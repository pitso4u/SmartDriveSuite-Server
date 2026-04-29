package com.drivingschool.instructor.database.entity;

import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.ForeignKey;
import androidx.room.Index;
import androidx.room.PrimaryKey;

import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * Session Entity - represents a lesson session (matches spec's sessions table)
 */
@Entity(
        tableName = "sessions",
        foreignKeys = {
                @ForeignKey(
                        entity = LearnerEntity.class,
                        parentColumns = "id",
                        childColumns = "learner_id",
                        onDelete = ForeignKey.CASCADE
                ),
                @ForeignKey(
                        entity = VehicleEntity.class,
                        parentColumns = "id",
                        childColumns = "vehicle_id",
                        onDelete = ForeignKey.SET_NULL
                )
        },
        indices = {
                @Index("learner_id"),
                @Index("vehicle_id"),
                @Index("instructor_id")
        }
)
public class SessionEntity {
    @PrimaryKey(autoGenerate = false)
    @ColumnInfo(name = "id")
    public String id; // UUID generated on device

    @ColumnInfo(name = "learner_id")
    public String learnerId;

    @ColumnInfo(name = "instructor_id")
    public String instructorId;

    @ColumnInfo(name = "vehicle_id")
    public String vehicleId;

    @ColumnInfo(name = "start_time")
    public Date startTime;

    @ColumnInfo(name = "end_time")
    public Date endTime;

    @ColumnInfo(name = "start_km")
    public Double startKm;

    @ColumnInfo(name = "end_km")
    public Double endKm;

    @ColumnInfo(name = "total_km")
    public Double totalKm;

    @ColumnInfo(name = "total_time")
    public Long totalTime; // in milliseconds

    @ColumnInfo(name = "activity_log")
    public List<Map<String, Object>> activityLog;

    @ColumnInfo(name = "status")
    public String status; // started, paused, completed, cancelled

    @ColumnInfo(name = "notes")
    public String notes;

    @ColumnInfo(name = "sync_status")
    public String syncStatus; // pending, synced, failed

    @ColumnInfo(name = "server_id")
    public String serverId; // ID from server after sync

    @ColumnInfo(name = "created_at")
    public Date createdAt;

    @ColumnInfo(name = "updated_at")
    public Date updatedAt;

    public SessionEntity() {
        this.createdAt = new Date();
        this.updatedAt = new Date();
        this.syncStatus = "pending";
    }

    // Calculate total time in minutes
    public long getTotalTimeInMinutes() {
        if (totalTime == null) return 0;
        return totalTime / (1000 * 60);
    }

    // Check if session is active
    public boolean isActive() {
        return "started".equals(status) || "paused".equals(status);
    }
}










