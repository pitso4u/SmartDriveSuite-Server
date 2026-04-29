package com.bakubung.christmas;

import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PointF;

import java.util.Random;

/**
 * Represents a single snowflake used by the ChristmasOverlayView.
 *
 * Objects are reused to avoid allocations during animation.
 */
class Snowflake {

    private static final float MIN_SIZE_DP = 4f;
    private static final float MAX_SIZE_DP = 10f;
    private static final float MIN_SPEED_DP_PER_SEC = 40f;
    private static final float MAX_SPEED_DP_PER_SEC = 120f;
    private static final float MIN_DRIFT_DP_PER_SEC = -20f;
    private static final float MAX_DRIFT_DP_PER_SEC = 20f;

    private final PointF position = new PointF();
    private float velocityY;
    private float velocityX;
    private float sizePx;
    private float alpha;

    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Path path = new Path();

    Snowflake(float density, int width, int height, Random random) {
        paint.setStyle(Paint.Style.STROKE);
        paint.setStrokeWidth(1.5f * density);
        paint.setColor(0xFFFFFFFF); // white

        reset(width, height, random, true, density);
    }

    void reset(int width, int height, Random random, boolean randomY, float density) {
        float minSizePx = MIN_SIZE_DP * density;
        float maxSizePx = MAX_SIZE_DP * density;

        sizePx = minSizePx + random.nextFloat() * (maxSizePx - minSizePx);
        alpha = 0.4f + random.nextFloat() * 0.6f; // between 0.4 and 1.0

        float minSpeed = MIN_SPEED_DP_PER_SEC * density;
        float maxSpeed = MAX_SPEED_DP_PER_SEC * density;
        velocityY = minSpeed + random.nextFloat() * (maxSpeed - minSpeed);

        float minDrift = MIN_DRIFT_DP_PER_SEC * density;
        float maxDrift = MAX_DRIFT_DP_PER_SEC * density;
        velocityX = minDrift + random.nextFloat() * (maxDrift - minDrift);

        position.x = random.nextFloat() * width;
        position.y = randomY ? random.nextFloat() * height : -sizePx;

        path.reset();
    }

    void update(float deltaSeconds, int width, int height, Random random, float density) {
        position.y += velocityY * deltaSeconds;
        position.x += velocityX * deltaSeconds;

        // Wrap horizontally
        if (position.x < -sizePx) {
            position.x = width + sizePx;
        } else if (position.x > width + sizePx) {
            position.x = -sizePx;
        }

        // If out of bottom, reset to top
        if (position.y - sizePx > height) {
            reset(width, height, random, false, density);
        }
    }

    void draw(android.graphics.Canvas canvas) {
        final int alphaInt = (int) (alpha * 255);
        paint.setAlpha(alphaInt);

        float cx = position.x;
        float cy = position.y;
        float r = sizePx * 0.5f;

        // Simple snowflake: 3 crossing lines
        canvas.drawLine(cx - r, cy, cx + r, cy, paint);
        canvas.drawLine(cx, cy - r, cx, cy + r, paint);
        canvas.drawLine(cx - r * 0.7f, cy - r * 0.7f, cx + r * 0.7f, cy + r * 0.7f, paint);
        canvas.drawLine(cx - r * 0.7f, cy + r * 0.7f, cx + r * 0.7f, cy - r * 0.7f, paint);
    }
}









