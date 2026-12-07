import { Alert, Button } from "@mui/material";

import { getErrorMessage } from "../utils/errors";

// Error box for failed data loads, with a retry button.
// 401s never reach here for long: the Axios interceptor logs the user out.
// notFoundMessage: shown instead of the server text for 404 / bad ID (400).
const QueryError = ({ error, onRetry, notFoundMessage }) => {
  const status = error?.response?.status;
  const isNotFound = Boolean(notFoundMessage) && (status === 404 || status === 400);
  const message = isNotFound ? notFoundMessage : getErrorMessage(error, "Could not load data.");

  return (
    <Alert
      severity={status === 429 ? "warning" : "error"}
      action={
        onRetry && !isNotFound ? (
          <Button color="inherit" size="small" onClick={() => onRetry()}>
            Retry
          </Button>
        ) : undefined
      }
    >
      {message}
    </Alert>
  );
};

export default QueryError;
