const { normalizeOptionText } = require("../utils/questionOptionNormalizer");

describe("normalizeOptionText", () => {
    it("trims leading and trailing spaces and collapses internal spaces", () => {
        expect(normalizeOptionText("  option   one  ")).toBe("Option one.");
    });

    it("ensures a single full stop at the end when none is present", () => {
        expect(normalizeOptionText("Option one")).toBe("Option one.");
    });

    it("reduces multiple full stops at the end to a single one", () => {
        expect(normalizeOptionText("Option one..")).toBe("Option one.");
        expect(normalizeOptionText("Option one....")).toBe("Option one.");
    });

    it("capitalizes the first letter of the option", () => {
        expect(normalizeOptionText("option one")).toBe("Option one.");
    });

    it("capitalizes the first letter after each full stop and fixes spacing", () => {
        expect(normalizeOptionText("first sentence.second sentence")).toBe("First sentence. Second sentence.");
        expect(normalizeOptionText("first sentence.  second sentence")).toBe("First sentence. Second sentence.");
        expect(normalizeOptionText("first sentence .second sentence")).toBe("First sentence. Second sentence.");
    });

    it("handles options that already end with a properly spaced full stop", () => {
        expect(normalizeOptionText("Option one.")).toBe("Option one.");
    });

    it("returns empty string unchanged (apart from rules) when input is empty or whitespace", () => {
        expect(normalizeOptionText("")).toBe("");
        expect(normalizeOptionText("   ")).toBe("");
    });

    it("returns null for null input and preserves non-string values", () => {
        expect(normalizeOptionText(null)).toBeNull();
        // non-string values are returned as-is to avoid changing meaning
        expect(normalizeOptionText(123)).toBe(123);
    });
});


