package com.bakubung.christmas;

import java.time.LocalDate;

/**
 * Configuration and date logic for seasonal Christmas effects.
 *
 * This is designed to be reusable every year between 15 November and 7 January (inclusive).
 */
public class ChristmasConfig {

    /**
     * Manual runtime toggle for Christmas effects.
     * Can be flipped from anywhere in the app if you want to force-disable.
     */
    public static boolean enableChristmasEffects = true;

    /**
     * Returns true if today's date falls within the festive window.
     *
     * Window rule:
     *  - Active from 15 November through 31 December.
     *  - Also active from 1 January through 7 January.
     *
     * This pattern repeats every year and ensures the animation
     * automatically disables after 7 January of any year (e.g. 2026-01-07).
     */
    public static boolean isChristmasActive() {
        LocalDate today = LocalDate.now();
        int month = today.getMonthValue();
        int day = today.getDayOfMonth();

        boolean inNov = (month == 11 && day >= 15);
        boolean inDec = (month == 12);
        boolean inJan = (month == 1 && day <= 7);

        return inNov || inDec || inJan;
    }

    /**
     * Convenience method that combines date logic and manual toggle.
     */
    public static boolean shouldShowChristmasEffects() {
        return enableChristmasEffects && isChristmasActive();
    }
}









