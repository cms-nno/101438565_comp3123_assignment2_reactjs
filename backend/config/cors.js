const logger = require("./logger");

/**
 * CORS (Cross-Origin Resource Sharing)
 *
 * The React app (e.g. http://localhost:3001) and this API
 * (e.g. http://localhost:3000) have different origins because their ports differ.
 * Browsers block cross-origin requests unless the API says which origins are
 * allowed. Only the origins listed in CORS_ORIGIN can call the API from a browser.
 */
const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:3001,http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const corsOptions = {
  origin: (origin, callback) => {
    // Requests without an Origin header (Postman, curl, server-to-server)
    // are not browser cross-origin requests, so CORS does not apply.
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    logger.warn("CORS request blocked", { origin });

    // false = send no CORS headers, so the browser blocks the response.
    return callback(null, false);
  },

  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],

  // Authorization carries the JWT; Content-Type is needed for JSON bodies.
  allowedHeaders: ["Content-Type", "Authorization"],

  // Let the React app read the rate-limit headers (to show "try again in N s").
  exposedHeaders: ["RateLimit", "RateLimit-Policy", "Retry-After"],

  // The JWT is sent in a header, not in a cookie, so credentials are not needed.
  credentials: false,

  // Browsers may cache the preflight (OPTIONS) result for 10 minutes.
  maxAge: 600,
};

module.exports = { corsOptions, allowedOrigins };
