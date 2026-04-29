package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

/**
 * Login Response model
 */
public class LoginResponse {
    @SerializedName("success")
    public boolean success;

    @SerializedName("accessToken")
    public String accessToken;

    @SerializedName("refreshToken")
    public String refreshToken;

    @SerializedName("instructor")
    public InstructorInfo instructor;

    @SerializedName("message")
    public String message;

    public static class InstructorInfo {
        @SerializedName("instructor_id")
        public String id;

        @SerializedName("instructor_name")
        public String name;

        @SerializedName("username")
        public String username;

        @SerializedName("role")
        public String role;
    }
}










