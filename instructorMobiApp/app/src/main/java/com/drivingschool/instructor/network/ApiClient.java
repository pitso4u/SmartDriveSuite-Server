package com.drivingschool.instructor.network;

import android.content.Context;

import com.drivingschool.instructor.utils.PreferenceManager;
import com.google.gson.Gson;
import com.google.gson.GsonBuilder;

import java.util.concurrent.TimeUnit;

import okhttp3.OkHttpClient;
import okhttp3.Request;
import okhttp3.logging.HttpLoggingInterceptor;
import retrofit2.Retrofit;
import retrofit2.converter.gson.GsonConverterFactory;

/**
 * API Client for server communication
 * Manages Retrofit instance and authentication
 */
public class ApiClient {
    private static ApiClient instance;
    private final Retrofit retrofit;
    private final ApiService apiService;
    private final PreferenceManager preferenceManager;

    private ApiClient(Context context) {
        this.preferenceManager = new PreferenceManager(context);

        // Logging interceptor
        HttpLoggingInterceptor loggingInterceptor = new HttpLoggingInterceptor();
        loggingInterceptor.setLevel(HttpLoggingInterceptor.Level.BODY);

        // OkHttp client with authentication
        OkHttpClient okHttpClient = new OkHttpClient.Builder()
                .addInterceptor(loggingInterceptor)
                .addInterceptor(chain -> {
                    Request original = chain.request();
                    Request.Builder requestBuilder = original.newBuilder();

                    // Add auth token if available
                    String token = preferenceManager.getAccessToken();
                    if (token != null) {
                        requestBuilder.header("Authorization", "Bearer " + token);
                    }

                    requestBuilder.header("Content-Type", "application/json");
                    Request request = requestBuilder.build();
                    return chain.proceed(request);
                })
                .connectTimeout(30, TimeUnit.SECONDS)
                .readTimeout(30, TimeUnit.SECONDS)
                .writeTimeout(30, TimeUnit.SECONDS)
                .build();

        // Gson with custom date format
        Gson gson = new GsonBuilder()
                .setDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
                .setLenient()
                .create();

        // Retrofit instance
        String baseUrl = preferenceManager.getServerUrl();
        if (!baseUrl.endsWith("/")) {
            baseUrl += "/";
        }

        this.retrofit = new Retrofit.Builder()
                .baseUrl(baseUrl)
                .client(okHttpClient)
                .addConverterFactory(GsonConverterFactory.create(gson))
                .build();

        this.apiService = retrofit.create(ApiService.class);
    }

    public static void initialize(Context context) {
        if (instance == null) {
            synchronized (ApiClient.class) {
                if (instance == null) {
                    instance = new ApiClient(context.getApplicationContext());
                }
            }
        }
    }

    public static ApiClient getInstance() {
        if (instance == null) {
            throw new IllegalStateException("ApiClient must be initialized first");
        }
        return instance;
    }

    public ApiService getApiService() {
        return apiService;
    }

    public void updateBaseUrl(String newBaseUrl) {
        preferenceManager.setServerUrl(newBaseUrl);
        // Note: In production, you might want to recreate the Retrofit instance here
    }
}










