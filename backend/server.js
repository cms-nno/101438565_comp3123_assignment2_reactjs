require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const morgan = require("morgan");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const logger = require("./config/logger");
const { corsOptions } = require("./config/cors");
const { UPLOAD_DIR } = require("./utils/fileUtils");

const userRoutes = require("./routes/userRoutes");
const employeeRoutes = require("./routes/employeeRoutes");

const app = express();

// CORS runs first so that every response, including 401, 404 and 429
// errors, carries CORS headers. Without them the browser would hide the
// real status from the React app and report a generic "Network Error".
app.use(cors(corsOptions));

app.use(helmet());

// Log HTTP requests, including method, path, status, and response time.
app.use(
  morgan("combined", {
    stream: {
      write: (message) => logger.info(message.trim()),
    },
  })
);

app.use(express.json({ limit: "100kb" }));

// Uploaded profile pictures are served as static files.
// Helmet sets Cross-Origin-Resource-Policy: same-origin by default, which
// would stop the React app (another origin) from showing the images, so it
// is relaxed for this folder only. File names are random UUIDs.
app.use(
  "/uploads",
  (req, res, next) => {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    next();
  },
  express.static(UPLOAD_DIR, {
    dotfiles: "deny",
    index: false,
    maxAge: "1d",
  })
);

// Health check endpoint
app.get("/health", (req, res) => {
  const databaseStates = ["disconnected", "connected", "connecting", "disconnecting"];

  return res.status(200).json({
    status: "OK",
    message: "API is running",
    database: databaseStates[mongoose.connection.readyState] || "unknown",
    uptime_seconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

// Rate limiting: by default a maximum of 100 requests per 15 minutes per IP.
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_MAX) || 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api", apiLimiter);

// Connect to MongoDB before handling API requests.
// This supports Vercel serverless deployments.
app.use("/api", async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (error) {
    logger.error("MongoDB connection failed", {
      message: error.message,
    });

    return res.status(503).json({
      message: "Database temporarily unavailable",
    });
  }
});

// API routes
app.use("/api/v1/user", userRoutes);
app.use("/api/v1/emp", employeeRoutes);

// Root endpoint
app.get("/", (req, res) => {
  res.status(200).json({
    message: "COMP3123 Assignment 2 API is running",
  });
});

// Handle unsupported routes.
app.use((req, res) => {
  logger.warn("Route not found", {
    method: req.method,
    path: req.path,
    status: 404,
  });

  return res.status(404).json({
    message: "Route not found",
  });
});

// Centralized error handler.
app.use((err, req, res, next) => {
  logger.error("Request error", {
    method: req.method,
    path: req.path,
    message: err.message,
    status: err.status || 500,
  });

  if (res.headersSent) {
    return next(err);
  }

  // Malformed JSON submitted to express.json().
  if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    Object.prototype.hasOwnProperty.call(err, "body")
  ) {
    return res.status(400).json({
      message: "Invalid JSON request body",
    });
  }

  // Request body exceeds the configured body-size limit.
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      message: "Request body is too large",
    });
  }

  return res.status(500).json({
    message: "Internal server error",
  });
});

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      logger.info("Server started", { port: PORT });
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    logger.error("Server startup failed", {
      message: error.message,
    });

    console.error("Server startup failed:", error.message);
    process.exitCode = 1;
  }
};

// Start a local server only when running this file directly.
// Vercel imports the Express app instead.
if (require.main === module) {
  startServer();
}

module.exports = app;
