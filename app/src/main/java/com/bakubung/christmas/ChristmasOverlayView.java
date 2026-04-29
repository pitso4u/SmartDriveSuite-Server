package com.bakubung.christmas;

import android.content.Context;
import android.graphics.Canvas;
import android.util.AttributeSet;
import android.view.Choreographer;
import android.view.View;
import android.view.ViewGroup;

import androidx.annotation.Nullable;

import java.util.Random;

/**
 * A lightweight, GPU-friendly overlay that renders falling snowflakes.
 *
 * - Sits above all UI but is fully touch-transparent.
 * - Uses Choreographer for ~60 FPS where possible.
 * - Reuses Snowflake objects to minimize allocations.
 */
public class ChristmasOverlayView extends View implements Choreographer.FrameCallback {

    private static final int MAX_SNOWFLAKES = 72; // within 60–80 guideline

    private final Random random = new Random();
    private Snowflake[] snowflakes;

    private boolean isRunning = false;
    private long lastFrameTimeNanos = 0L;
    private final float density;

    public ChristmasOverlayView(Context context) {
        this(context, null);
    }

    public ChristmasOverlayView(Context context, @Nullable AttributeSet attrs) {
        this(context, attrs, 0);
    }

    public ChristmasOverlayView(Context context, @Nullable AttributeSet attrs, int defStyleAttr) {
        super(context, attrs, defStyleAttr);
        setWillNotDraw(false);
        setClickable(false);
        setFocusable(false);
        setLayerType(LAYER_TYPE_HARDWARE, null);
        setZ(999f);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);

        density = getResources().getDisplayMetrics().density;
    }

    @Override
    protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        start();
    }

    @Override
    protected void onDetachedFromWindow() {
        stop();
        super.onDetachedFromWindow();
    }

    @Override
    protected void onSizeChanged(int w, int h, int oldw, int oldh) {
        super.onSizeChanged(w, h, oldw, oldh);
        initSnowflakes(w, h);
    }

    private void initSnowflakes(int width, int height) {
        if (width <= 0 || height <= 0) {
            return;
        }

        snowflakes = new Snowflake[MAX_SNOWFLAKES];
        for (int i = 0; i < MAX_SNOWFLAKES; i++) {
            snowflakes[i] = new Snowflake(density, width, height, random);
        }
    }

    public void start() {
        if (isRunning) return;
        isRunning = true;
        lastFrameTimeNanos = 0L;
        Choreographer.getInstance().postFrameCallback(this);
    }

    public void stop() {
        if (!isRunning) return;
        isRunning = false;
        Choreographer.getInstance().removeFrameCallback(this);
    }

    @Override
    public void doFrame(long frameTimeNanos) {
        if (!isRunning) return;

        if (lastFrameTimeNanos == 0L) {
            lastFrameTimeNanos = frameTimeNanos;
        }
        long deltaNanos = frameTimeNanos - lastFrameTimeNanos;
        lastFrameTimeNanos = frameTimeNanos;

        float deltaSeconds = deltaNanos / 1_000_000_000f;
        if (deltaSeconds <= 0f || deltaSeconds > 0.1f) {
            deltaSeconds = 1f / 60f;
        }

        if (snowflakes != null) {
            int width = getWidth();
            int height = getHeight();
            for (int i = 0; i < snowflakes.length; i++) {
                snowflakes[i].update(deltaSeconds, width, height, random, density);
            }
        }

        invalidate();
        Choreographer.getInstance().postFrameCallback(this);
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);

        if (snowflakes == null) {
            return;
        }

        for (int i = 0; i < snowflakes.length; i++) {
            snowflakes[i].draw(canvas);
        }
    }

    @Override
    public boolean onTouchEvent(android.view.MotionEvent event) {
        // Let all touches pass through to underlying views
        return false;
    }

    /**
     * Utility method to attach this overlay to the top of a root content view.
     */
    public static ChristmasOverlayView attachIfEnabled(View root) {
        if (!ChristmasConfig.shouldShowChristmasEffects()) {
            return null;
        }
        if (!(root instanceof ViewGroup)) {
            return null;
        }
        ViewGroup rootGroup = (ViewGroup) root;
        Context context = root.getContext();
        ChristmasOverlayView overlay = new ChristmasOverlayView(context);
        overlay.setLayoutParams(new ViewGroup.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT
        ));
        overlay.setClickable(false);
        overlay.setFocusable(false);
        overlay.setLayerType(LAYER_TYPE_HARDWARE, null);
        overlay.setZ(999f);
        rootGroup.addView(overlay);
        return overlay;
    }
}









