// Turn an Axios error into a message a user can understand.
// Handles network/CORS failures, 401, 404, 413, 429, validation errors and 5xx.
export const getErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (!error) return fallback;

  // No response at all: backend down, wrong URL, timeout, or blocked by CORS.
  if (!error.response) {
    if (error.code === "ECONNABORTED") {
      return "The server took too long to respond. Please try again.";
    }
    return "Cannot reach the server. Check that the backend is running and try again.";
  }

  const { status, data, headers } = error.response;

  if (status === 429) {
    const retryAfter = Number(headers?.["retry-after"]);
    const wait =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? ` Try again in ${formatWait(retryAfter)}.`
        : " Please wait a few minutes and try again.";
    return `Too many requests.${wait}`;
  }

  if (status === 413) {
    return data?.message || "The file is too large.";
  }

  if (status >= 500) {
    return data?.message === "Database temporarily unavailable"
      ? "The database is temporarily unavailable. Please try again shortly."
      : "The server had a problem. Please try again later.";
  }

  // Validation errors: show the individual messages.
  if (Array.isArray(data?.errors) && data.errors.length > 0) {
    const messages = data.errors.map((item) =>
      typeof item === "string" ? item : item.message
    );
    return [...new Set(messages)].join(" • ");
  }

  return data?.message || fallback;
};

// Map backend validation errors ([{ field, message }]) to { field: message }
// so each form field can show its own error.
export const getFieldErrors = (error) => {
  const errors = error?.response?.data?.errors;
  if (!Array.isArray(errors)) return {};

  return errors.reduce((result, item) => {
    if (item && typeof item === "object" && item.field && !result[item.field]) {
      result[item.field] = item.message;
    }
    return result;
  }, {});
};

const formatWait = (seconds) => {
  if (seconds < 60) return `${seconds} second${seconds === 1 ? "" : "s"}`;
  const minutes = Math.ceil(seconds / 60);
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
};
