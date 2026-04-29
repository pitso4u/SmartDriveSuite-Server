package com.drivingschool.instructor.database;

import android.content.Context;

import androidx.room.Database;
import androidx.room.Room;
import androidx.room.RoomDatabase;
import androidx.room.TypeConverters;

import com.drivingschool.instructor.database.dao.LearnerDao;
import com.drivingschool.instructor.database.dao.SessionDao;
import com.drivingschool.instructor.database.dao.VehicleDao;
import com.drivingschool.instructor.database.dao.VehicleLogDao;
import com.drivingschool.instructor.database.entity.LearnerEntity;
import com.drivingschool.instructor.database.entity.SessionEntity;
import com.drivingschool.instructor.database.entity.VehicleEntity;
import com.drivingschool.instructor.database.entity.VehicleLogEntity;

/**
 * Room Database for offline-first data storage
 * Stores learners, sessions, vehicles, and vehicle logs locally
 */
@Database(
        entities = {
                LearnerEntity.class,
                SessionEntity.class,
                VehicleEntity.class,
                VehicleLogEntity.class
        },
        version = 1,
        exportSchema = false
)
@TypeConverters({Converters.class})
public abstract class AppDatabase extends RoomDatabase {
    private static final String DATABASE_NAME = "instructor_db";
    private static volatile AppDatabase INSTANCE;

    public abstract LearnerDao learnerDao();
    public abstract SessionDao sessionDao();
    public abstract VehicleDao vehicleDao();
    public abstract VehicleLogDao vehicleLogDao();

    public static AppDatabase getInstance(Context context) {
        if (INSTANCE == null) {
            synchronized (AppDatabase.class) {
                if (INSTANCE == null) {
                    INSTANCE = Room.databaseBuilder(
                            context.getApplicationContext(),
                            AppDatabase.class,
                            DATABASE_NAME
                    )
                            .fallbackToDestructiveMigration()
                            .build();
                }
            }
        }
        return INSTANCE;
    }
}










