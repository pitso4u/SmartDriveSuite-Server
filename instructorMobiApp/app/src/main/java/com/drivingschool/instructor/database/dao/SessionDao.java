package com.drivingschool.instructor.database.dao;

import androidx.lifecycle.LiveData;
import androidx.room.Dao;
import androidx.room.Delete;
import androidx.room.Insert;
import androidx.room.OnConflictStrategy;
import androidx.room.Query;
import androidx.room.Update;

import com.drivingschool.instructor.database.entity.SessionEntity;

import java.util.List;

/**
 * Data Access Object for Sessions
 */
@Dao
public interface SessionDao {
    @Insert(onConflict = OnConflictStrategy.REPLACE)
    long insert(SessionEntity session);

    @Update
    void update(SessionEntity session);

    @Delete
    void delete(SessionEntity session);

    @Query("SELECT * FROM sessions WHERE id = :sessionId LIMIT 1")
    LiveData<SessionEntity> getSessionById(String sessionId);

    @Query("SELECT * FROM sessions WHERE id = :sessionId LIMIT 1")
    SessionEntity getSessionByIdSync(String sessionId);

    @Query("SELECT * FROM sessions WHERE instructor_id = :instructorId ORDER BY start_time DESC")
    LiveData<List<SessionEntity>> getSessionsByInstructor(String instructorId);

    @Query("SELECT * FROM sessions WHERE learner_id = :learnerId ORDER BY start_time DESC")
    LiveData<List<SessionEntity>> getSessionsByLearner(String learnerId);

    @Query("SELECT * FROM sessions WHERE status = :status AND instructor_id = :instructorId LIMIT 1")
    LiveData<SessionEntity> getActiveSession(String status, String instructorId);

    @Query("SELECT * FROM sessions WHERE status IN ('started', 'paused') AND instructor_id = :instructorId LIMIT 1")
    SessionEntity getActiveSessionSync(String instructorId);

    @Query("SELECT * FROM sessions WHERE sync_status = 'pending'")
    List<SessionEntity> getPendingSyncSessions();

    @Query("SELECT * FROM sessions WHERE status = 'completed' AND instructor_id = :instructorId ORDER BY start_time DESC LIMIT :limit")
    LiveData<List<SessionEntity>> getRecentCompletedSessions(String instructorId, int limit);

    @Query("SELECT COUNT(*) FROM sessions WHERE instructor_id = :instructorId AND status = 'completed'")
    LiveData<Integer> getTotalSessionCount(String instructorId);

    @Query("UPDATE sessions SET sync_status = :syncStatus, server_id = :serverId WHERE id = :sessionId")
    void updateSyncStatus(String sessionId, String syncStatus, String serverId);

    @Query("DELETE FROM sessions WHERE status = 'cancelled' AND sync_status = 'synced'")
    void cleanupSyncedCancelledSessions();
}










