package com.drivingschool.instructor.model;

import com.google.gson.annotations.SerializedName;

/**
 * Generic API Response wrapper
 */
public class ApiResponse<T> {
    @SerializedName("success")
    public boolean success;

    @SerializedName("data")
    public T data;

    @SerializedName("message")
    public String message;

    @SerializedName("error")
    public String error;

    public ApiResponse() {
    }

    public boolean isSuccess() {
        return success;
    }

    public String getErrorMessage() {
        return error != null ? error : message;
    }
}










