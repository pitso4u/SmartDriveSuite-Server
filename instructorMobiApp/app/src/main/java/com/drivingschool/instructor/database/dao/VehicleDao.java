package com.drivingschool.instructor.database.dao;

import androidx.lifecycle.LiveData;
import androidx.room.Dao;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;
import androidx.room.Update;

import com.drivingschool.instructor.database.entity.VehicleEntity;

import java.util.List;

/**
 * Data Access Object for Vehicles
 */
@Dao
public interface VehicleDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    long insert(VehicleEntity vehicle);

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertAll(List<VehicleEntity> vehicles);

    @Update
    void update(VehicleEntity vehicle);

    @Query("SELECT * FROM vehicles WHERE id = :vehicleId LIMIT 1")
    LiveData<VehicleEntity> getVehicleById(String vehicleId);

    @Query("SELECT * FROM vehicles WHERE id = :vehicleId LIMIT 1")
    VehicleEntity getVehicleByIdSync(String vehicleId);

    @Query("SELECT * FROM vehicles WHERE status = 'Active' ORDER BY code ASC")
    LiveData<List<VehicleEntity>> getAllActiveVehicles();

    @Query("SELECT * FROM vehicles ORDER BY code ASC")
    LiveData<List<VehicleEntity>> getAllVehicles();

    @Query("UPDATE vehicles SET current_odometer = :odometer WHERE id = :vehicleId")
    void updateOdometer(String vehicleId, Double odometer);

    @Query("SELECT COUNT(*) FROM vehicles WHERE status = 'Active'")
    LiveData<Integer> getActiveVehicleCount();
}










