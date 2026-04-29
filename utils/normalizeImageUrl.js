/**
 * Normalizes image URLs/paths so we store a compact value in the DB (usually just the filename),
 * while still accepting full URLs or various relative path forms from clients.
 *
 * Examples:
 * - "http://host:3003/api/uploads/abc.png" -> "abc.png"
 * - "/api/uploads/abc.png" -> "abc.png"
 * - "/uploads/abc.png" -> "abc.png"
 * - "uploads/abc.png" -> "abc.png"
 */
function normalizeImageUrl(imageUrl, logger) {
  if (!imageUrl || typeof imageUrl !== "string") return null;

  const trimmed = imageUrl.trim();
  if (trimmed === "") return null;

  // Remove query/hash fragments early (common when users paste URLs)
  const withoutQueryOrHash = trimmed.split(/[?#]/)[0];

  // Helper: always store filename only
  const toFilename = (value) => {
    if (!value || typeof value !== "string") return null;
    const v = value.trim().replace(/^\/+/, "");
    if (!v) return null;
    // Use Node's path basename which handles both "/" and "\".
    // We require lazily to keep the util tiny and avoid unused deps when bundled.
    // eslint-disable-next-line global-require
    const path = require("path");
    return path.basename(v);
  };

  try {
    if (withoutQueryOrHash.startsWith("http://") || withoutQueryOrHash.startsWith("https://")) {
      const url = new URL(withoutQueryOrHash);
      const path = url.pathname.replace(/^\/+/, "");

      if (path.startsWith("api/uploads/")) {
        return toFilename(path.replace(/^api\/uploads\//, ""));
      }

      if (path.startsWith("uploads/")) {
        return toFilename(path.replace(/^uploads\//, ""));
      }

      return toFilename(path);
    }
  } catch (err) {
    if (logger && typeof logger.warn === "function") {
      logger.warn(`Unable to parse image URL "${trimmed}": ${err.message}`);
    }
  }

  if (withoutQueryOrHash.startsWith("/api/uploads/")) {
    return toFilename(withoutQueryOrHash.replace(/^\/?api\/uploads\//, ""));
  }

  if (withoutQueryOrHash.startsWith("api/uploads/")) {
    return toFilename(withoutQueryOrHash.replace(/^api\/uploads\//, ""));
  }

  if (withoutQueryOrHash.startsWith("/uploads/")) {
    return toFilename(withoutQueryOrHash.replace(/^\/?uploads\//, ""));
  }

  if (withoutQueryOrHash.startsWith("uploads/")) {
    return toFilename(withoutQueryOrHash.replace(/^uploads\//, ""));
  }

  return toFilename(withoutQueryOrHash) || null;
}

module.exports = { normalizeImageUrl };


