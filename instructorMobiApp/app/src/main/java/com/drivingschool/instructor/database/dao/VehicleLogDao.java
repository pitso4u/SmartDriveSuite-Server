package com.drivingschool.instructor.database.dao;

import androidx.lifecycle.LiveData;
import androidx.room.Dao;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;

import com.drivingschool.instructor.database.entity.VehicleLogEntity;

import java.util.List;

/**
 * Data Access Object for Vehicle Logs
 */
@Dao
public interface VehicleLogDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    long insert(VehicleLogEntity vehicleLog);

    @Query("SELECT * FROM vehicle_logs WHERE vehicle_id = :vehicleId ORDER BY timestamp DESC")
    LiveData<List<VehicleLogEntity>> getLogsByVehicle(String vehicleId);

    @Query("SELECT * FROM vehicle_logs WHERE instructor_id = :instructorId ORDER BY timestamp DESC LIMIT :limit")
    LiveData<List<VehicleLogEntity>> getRecentLogsByInstructor(String instructorId, int limit);

    @Query("SELECT * FROM vehicle_logs WHERE sync_status = 'pending'")
    List<VehicleLogEntity> getPendingSyncLogs();

    @Query("UPDATE vehicle_logs SET sync_status = :syncStatus WHERE id = :logId")
    void updateSyncStatus(String logId, String syncStatus);
}










