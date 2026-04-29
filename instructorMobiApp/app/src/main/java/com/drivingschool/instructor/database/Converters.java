package com.drivingschool.instructor.database;

import androidx.room.TypeConverter;

import com.google.gson.Gson;
import com.google.gson.reflect.TypeToken;

import java.lang.reflect.Type;
import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * Type converters for Room Database
 */
public class Converters {
    private static final Gson gson = new Gson();

    @TypeConverter
    public static Date fromTimestamp(Long value) {
        return value == null ? null : new Date(value);
    }

    @TypeConverter
    public static Long dateToTimestamp(Date date) {
        return date == null ? null : date.getTime();
    }

    @TypeConverter
    public static String fromActivityLog(List<Map<String, Object>> activityLog) {
        if (activityLog == null) {
            return null;
        }
        return gson.toJson(activityLog);
    }

    @TypeConverter
    public static List<Map<String, Object>> toActivityLog(String activityLogString) {
        if (activityLogString == null) {
            return null;
        }
        Type type = new TypeToken<List<Map<String, Object>>>() {}.getType();
        return gson.fromJson(activityLogString, type);
    }
}










