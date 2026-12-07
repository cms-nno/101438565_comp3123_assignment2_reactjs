const crypto = require("crypto");
const multer = require("multer");

const logger = require("../config/logger");
const { UPLOAD_DIR } = require("../utils/fileUtils");

// 2 MB is plenty for a profile picture.
const MAX_FILE_SIZE = 2 * 1024 * 1024;

// Only these image types are accepted. The value is the extension we save.
const ALLOWED_MIME_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },

  // Never trust the original file name: it could contain "../" or clash
  // with another user's file. Each file gets a random UUID name instead.
  filename: (req, file, cb) => {
    cb(null, `${crypto.randomUUID()}${ALLOWED_MIME_TYPES[file.mimetype]}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (ALLOWED_MIME_TYPES[file.mimetype]) {
    return cb(null, true);
  }

  const error = new Error("Only JPEG, PNG or WEBP images are allowed");
  error.code = "INVALID_FILE_TYPE";
  return cb(error);
};

const upload = multer({
  storage,
  fileFilter,
  // upload.single() below already accepts only one file, in one field.
  limits: {
    fileSize: MAX_FILE_SIZE,
    fields: 10,
  },
});

/**
 * Accepts one file in the multipart field "profile_picture".
 * Multer errors are turned into clear 400/413 JSON responses instead of
 * falling through to the generic 500 handler.
 */
const uploadProfilePicture = (req, res, next) => {
  upload.single("profile_picture")(req, res, (error) => {
    if (!error) {
      return next();
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        logger.warn("Upload rejected: file too large", {
          userId: req.user?.id,
          status: 413,
        });

        return res.status(413).json({
          message: "Image must be 2 MB or smaller",
        });
      }

      logger.warn("Upload rejected", {
        userId: req.user?.id,
        code: error.code,
        status: 400,
      });

      const messages = {
        LIMIT_UNEXPECTED_FILE: "Send exactly one image, in the 'profile_picture' field",
        LIMIT_FILE_COUNT: "Send only one image",
        LIMIT_FIELD_COUNT: "Too many form fields in the upload",
        LIMIT_PART_COUNT: "Too many parts in the upload",
      };

      return res.status(400).json({
        message: messages[error.code] || "Invalid upload request",
      });
    }

    if (error.code === "INVALID_FILE_TYPE") {
      logger.warn("Upload rejected: invalid file type", {
        userId: req.user?.id,
        status: 400,
      });

      return res.status(400).json({ message: error.message });
    }

    return next(error);
  });
};

module.exports = { uploadProfilePicture, MAX_FILE_SIZE };
