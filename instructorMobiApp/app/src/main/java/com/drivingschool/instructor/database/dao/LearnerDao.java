package com.drivingschool.instructor.database.dao;

import androidx.lifecycle.LiveData;
import androidx.room.Dao;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;
import androidx.room.Update;

import com.drivingschool.instructor.database.entity.LearnerEntity;

import java.util.List;

/**
 * Data Access Object for Learners
 */
@Dao
public interface LearnerDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    long insert(LearnerEntity learner);

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    void insertAll(List<LearnerEntity> learners);

    @Update
    void update(LearnerEntity learner);

    @Query("SELECT * FROM learners WHERE id = :learnerId LIMIT 1")
    LiveData<LearnerEntity> getLearnerById(String learnerId);

    @Query("SELECT * FROM learners WHERE id = :learnerId LIMIT 1")
    LearnerEntity getLearnerByIdSync(String learnerId);

    @Query("SELECT * FROM learners WHERE qr_code = :qrCode LIMIT 1")
    LearnerEntity getLearnerByQRCode(String qrCode);

    @Query("SELECT * FROM learners WHERE is_active = 1 ORDER BY name ASC")
    LiveData<List<LearnerEntity>> getAllActiveLearners();

    @Query("SELECT * FROM learners WHERE name LIKE :searchQuery OR email LIKE :searchQuery OR phone LIKE :searchQuery")
    LiveData<List<LearnerEntity>> searchLearners(String searchQuery);

    @Query("DELETE FROM learners WHERE id = :learnerId")
    void deleteLearner(String learnerId);

    @Query("SELECT COUNT(*) FROM learners WHERE is_active = 1")
    LiveData<Integer> getActiveLearnerCount();
}










