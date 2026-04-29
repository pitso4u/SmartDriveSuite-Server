package com.drivingschool.instructor.network;

import com.drivingschool.instructor.model.ApiResponse;
import com.drivingschool.instructor.model.Learner;
import com.drivingschool.instructor.model.LoginRequest;
import com.drivingschool.instructor.model.LoginResponse;
import com.drivingschool.instructor.model.Session;
import com.drivingschool.instructor.model.SessionStartRequest;
import com.drivingschool.instructor.model.SessionEndRequest;
import com.drivingschool.instructor.model.SyncPushRequest;
import com.drivingschool.instructor.model.SyncPullResponse;
import com.drivingschool.instructor.model.Vehicle;
import com.drivingschool.instructor.model.VehicleLog;

import java.util.List;

import retrofit2.Call;
import retrofit2.http.Body;
import retrofit2.http.GET;
import retrofit2.http.POST;
import retrofit2.http.PUT;
import retrofit2.http.Path;
import retrofit2.http.Query;

/**
 * API Service interface for Retrofit
 * Defines all API endpoints as per the specification
 */
public interface ApiService {
    // ==================== Authentication ====================
    @POST("api/auth/login")
    Call<LoginResponse> login(@Body LoginRequest loginRequest);

    @POST("api/auth/refresh")
    Call<LoginResponse> refreshToken(@Body String refreshToken);

    // ==================== Learners ====================
    @GET("api/learners/{id}")
    Call<ApiResponse<Learner>> getLearner(@Path("id") String learnerId);

    @GET("api/learners")
    Call<ApiResponse<List<Learner>>> getAllLearners();

    // ==================== Sessions (NEW - as per spec) ====================
    @POST("api/sessions/start")
    Call<ApiResponse<Session>> startSession(@Body SessionStartRequest request);

    @POST("api/sessions/end")
    Call<ApiResponse<Session>> endSession(@Body SessionEndRequest request);

    @POST("api/sessions/pause")
    Call<ApiResponse<Session>> pauseSession(@Body String sessionId);

    @GET("api/sessions/{id}")
    Call<ApiResponse<Session>> getSession(@Path("id") String sessionId);

    @GET("api/instructors/{id}/sessions")
    Call<ApiResponse<List<Session>>> getInstructorSessions(
            @Path("id") String instructorId,
            @Query("from") String fromDate,
            @Query("to") String toDate
    );

    // ==================== Vehicles ====================
    @GET("api/vehicles")
    Call<ApiResponse<List<Vehicle>>> getVehicles();

    @GET("api/vehicles/{id}")
    Call<ApiResponse<Vehicle>> getVehicle(@Path("id") String vehicleId);

    @POST("api/vehicles/{id}/odometer")
    Call<ApiResponse<VehicleLog>> logOdometer(
            @Path("id") String vehicleId,
            @Body VehicleLog vehicleLog
    );

    // ==================== Sync (NEW - as per spec) ====================
    @POST("api/sync/push")
    Call<ApiResponse<SyncPullResponse>> syncPush(@Body SyncPushRequest request);

    @GET("api/sync/pull")
    Call<SyncPullResponse> syncPull(@Query("since") Long sinceTimestamp);

    // ==================== Device Registration ====================
    @POST("api/devices/register")
    Call<ApiResponse<Void>> registerDevice(@Body DeviceRegistrationRequest request);

    // Inner class for device registration
    class DeviceRegistrationRequest {
        public String instructorId;
        public String deviceToken;
        public String platform;

        public DeviceRegistrationRequest(String instructorId, String deviceToken) {
            this.instructorId = instructorId;
            this.deviceToken = deviceToken;
            this.platform = "android";
        }
    }
}










