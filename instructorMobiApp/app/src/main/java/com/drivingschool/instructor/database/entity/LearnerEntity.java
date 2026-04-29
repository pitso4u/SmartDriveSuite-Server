package com.drivingschool.instructor.database.entity;

import androidx.room.ColumnInfo;
import androidx.room.Entity;
import androidx.room.Index;
import androidx.room.PrimaryKey;

import java.util.Date;

/**
 * Learner Entity - cached learner data for offline access
 */
@Entity(
        tableName = "learners",
        indices = {@Index("qr_code")}
)
public class LearnerEntity {
    @PrimaryKey(autoGenerate = false)
    @ColumnInfo(name = "id")
    public String id;

    @ColumnInfo(name = "name")
    public String name;

    @ColumnInfo(name = "phone")
    public String phone;

    @ColumnInfo(name = "email")
    public String email;

    @ColumnInfo(name = "qr_code")
    public String qrCode;

    @ColumnInfo(name = "package_id")
    public String packageId;

    @ColumnInfo(name = "total_hours")
    public Double totalHours;

    @ColumnInfo(name = "total_km")
    public Double totalKm;

    @ColumnInfo(name = "is_active")
    public boolean isActive;

    @ColumnInfo(name = "created_at")
    public Date createdAt;

    @ColumnInfo(name = "updated_at")
    public Date updatedAt;

    @ColumnInfo(name = "last_synced")
    public Date lastSynced;

    public LearnerEntity() {
        this.isActive = true;
        this.totalHours = 0.0;
        this.totalKm = 0.0;
    }
}










