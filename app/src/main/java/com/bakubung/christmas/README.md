Christmas Overlay System
=========================

Package: `com.bakubung.christmas`

Files:
- `ChristmasOverlayView.java`
- `Snowflake.java`
- `ChristmasConfig.java`

How the animation works
-----------------------
- `ChristmasOverlayView` is a full-screen `View` that sits on top of your activity content.
- It renders up to ~72 lightweight `Snowflake` objects using `Canvas` drawing.
- Animation uses `Choreographer.FrameCallback` for smooth ~60 FPS where possible.
- `Snowflake` objects are **reused** (no per-frame allocations) for performance and battery efficiency.
- The overlay is **touch-transparent** and does not block interaction with underlying UI.

Date auto-removal logic
-----------------------
`ChristmasConfig.isChristmasActive()` uses a **yearly window**:
- Active **15 November – 31 December**
- Also active **1 January – 7 January**

In code:
- It checks today's month and day:
  - `(month == 11 && day >= 15)` OR
  - `(month == 12)` OR
  - `(month == 1 && day <= 7)`
- This pattern repeats every year, so the animation **automatically disables after 7 January** (e.g. 2026-01-07 and for all subsequent years).

Manual enable/disable
---------------------
- `ChristmasConfig.enableChristmasEffects` is a public static flag:
  - Set to `true` by default.
  - If set to `false`, **no overlays will be shown**, even inside the date window.
- The overlay is displayed only when:
  - `ChristmasConfig.isChristmasActive() == true` **AND**
  - `ChristmasConfig.enableChristmasEffects == true`

Integration pattern
-------------------
Typical integration inside an `Activity`:

1. Keep a field:
   - `private ChristmasOverlayView christmasOverlayView;`
2. After `setContentView(...)`, attach conditionally:
   - `ViewGroup root = findViewById(android.R.id.content);`
   - `christmasOverlayView = ChristmasOverlayView.attachIfEnabled(root);`
3. In `onDestroy()`:
   - `if (christmasOverlayView != null) { christmasOverlayView.stop(); }`

This ensures:
- Overlay sits above all UI (`MATCH_PARENT`, hardware layer, high `Z`).
- Animation is stopped when the activity is destroyed, preventing leaks.

How to disable it manually
--------------------------
- Global disable (for the whole app):
  - Somewhere at startup (e.g. in `Application` or main `Activity`), set:
    - `ChristmasConfig.enableChristmasEffects = false;`
- Per-activity disable:
  - Simply **do not attach** the overlay in that activity.

How to remove the system entirely
---------------------------------
1. Remove integration lines from activities (`ChristmasOverlayView.attachIfEnabled(...)` and any references to `ChristmasOverlayView` or `ChristmasConfig`).
2. Delete the package `com.bakubung.christmas` (the three Java files and this README).
3. Delete any related resources:
   - `res/drawable/snowflake_vector.xml`
   - `res/raw/christmas_snow.json` (if present)
   - Any custom `res/anim` Christmas animations you may have added.

After these removals, the app will behave exactly as before, with no Christmas overlay code or resources.









