const fs = require("fs");
const path = require("path");

const logger = require("../config/logger");

// All profile pictures are stored in backend/uploads.
const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// Public URL prefix under which uploads are served (see server.js).
const UPLOAD_URL_PREFIX = "/uploads/";

// Create the folder on start-up so Multer can write to it.
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * Escape characters that have a special meaning in regular expressions.
 * User search text is placed inside a MongoDB $regex, so it must be treated
 * as plain text. Otherwise input such as ".*" or "(a+)+" could change the
 * meaning of the query or cause a slow, catastrophic regex (ReDoS).
 */
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Check the first bytes ("magic numbers") of an uploaded file.
 * The MIME type sent by the browser can be faked, so this confirms that the
 * file really is a JPEG, PNG or WEBP image before it is kept.
 */
const hasValidImageSignature = async (filePath) => {
  const handle = await fs.promises.open(filePath, "r");

  try {
    const buffer = Buffer.alloc(12);
    await handle.read(buffer, 0, 12, 0);

    const isJpeg =
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;

    const isWebp =
      buffer.toString("ascii", 0, 4) === "RIFF" &&
      buffer.toString("ascii", 8, 12) === "WEBP";

    return isJpeg || isPng || isWebp;
  } finally {
    await handle.close();
  }
};

/**
 * Delete a stored picture.
 * Accepts either a stored public path ("/uploads/abc.png") or an absolute
 * path on disk. Only files directly inside UPLOAD_DIR can be removed, which
 * prevents path traversal such as "/uploads/../server.js".
 */
const removeUploadedFile = async (storedPath) => {
  if (!storedPath || typeof storedPath !== "string") {
    return;
  }

  const fileName = path.basename(storedPath);
  const fullPath = path.join(UPLOAD_DIR, fileName);

  if (path.dirname(fullPath) !== UPLOAD_DIR || fileName.startsWith(".")) {
    return;
  }

  try {
    await fs.promises.unlink(fullPath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      logger.error("Failed to delete uploaded file", {
        file: fileName,
        message: error.message,
      });
    }
  }
};

module.exports = {
  UPLOAD_DIR,
  UPLOAD_URL_PREFIX,
  escapeRegex,
  hasValidImageSignature,
  removeUploadedFile,
};
