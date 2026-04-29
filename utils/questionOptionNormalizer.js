/**
 * Normalize question option text according to the following rules (in order):
 * 1. Trim spacing:
 *    - Remove leading/trailing spaces.
 *    - Collapse multiple internal spaces to a single space.
 * 2. Sentence-ending full stops:
 *    - Ensure the option ends with exactly one full stop (.).
 *    - If there is no full stop at the end, add one.
 *    - If there are two or more full stops at the end, reduce them to one.
 * 3. Capitalization:
 *    - Capitalize the first letter of the option.
 *    - After any full stop (.), ensure the next letter is capitalized.
 * 4. Spacing after punctuation:
 *    - If a full stop is followed by no space, insert one.
 *    - If a full stop is followed by multiple spaces, reduce it to one.
 *
 * The function is designed to avoid changing the meaning of the text:
 * - It does not rewrite sentences.
 * - It only standardizes basic punctuation, spacing, and capitalization.
 *
 * @param {string | null | undefined} value
 * @returns {string | null}
 */
function normalizeOptionText(value) {
    if (value === null || value === undefined) {
        return null;
    }

    if (typeof value !== "string") {
        return value;
    }

    let text = value;

    // 1. Trim spacing and collapse multiple spaces
    text = text.replace(/\s+/g, " ").trim();
    // Remove spaces before a full stop (e.g. "word ." -> "word.")
    text = text.replace(/\s+\./g, ".");

    if (text === "") {
        return text;
    }

    // 2. Sentence-ending full stops - ensure exactly one "." at the end
    if (/\.+$/.test(text)) {
        // Reduce any run of "." at the end to a single "."
        text = text.replace(/\.+$/, ".");
    } else {
        // Add a full stop at the end if missing
        text = text + ".";
    }

    // 3 & 4. Capitalization and spacing after "."
    // Walk through the string and:
    // - ensure exactly one space after ".", when not at end
    // - capitalize the first letter of the string and the first letter after "."
    let result = "";
    let capitalizeNext = true; // capitalize first non-space letter at start and after each "."

    for (let i = 0; i < text.length; i++) {
        const ch = text[i];

        if (ch === ".") {
            // Always keep the period
            result += ".";

            // Skip any spaces immediately after "."
            let j = i + 1;
            while (j < text.length && text[j] === " ") {
                j++;
            }

            // Insert exactly one space if this is not the end of the string
            if (j < text.length) {
                result += " ";
            }

            // Next non-space character should be capitalized (if it's a letter)
            capitalizeNext = true;
            i = j - 1;
            continue;
        }

        if (capitalizeNext && /[a-zA-Z]/.test(ch)) {
            result += ch.toUpperCase();
            capitalizeNext = false;
        } else {
            result += ch;
            if (/[a-zA-Z]/.test(ch)) {
                // We've seen a letter, so don't auto-capitalize until after next "."
                capitalizeNext = false;
            }
        }
    }

    return result;
}

/**
 * Convenience helper to normalize up to three options in one call.
 *
 * @param {string | null | undefined} option1
 * @param {string | null | undefined} option2
 * @param {string | null | undefined} option3
 * @returns {{ option1: any, option2: any, option3: any }}
 */
function normalizeOptions(option1, option2, option3) {
    return {
        option1: normalizeOptionText(option1),
        option2: normalizeOptionText(option2),
        option3: normalizeOptionText(option3),
    };
}

module.exports = {
    normalizeOptionText,
    normalizeOptions,
};


