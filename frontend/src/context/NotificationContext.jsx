import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { Alert, Snackbar } from "@mui/material";

const NotificationContext = createContext(null);

// App-wide toast messages ("Employee saved", "Employee deleted", ...).
export const NotificationProvider = ({ children }) => {
  const [notification, setNotification] = useState(null);

  // severity: "success" | "info" | "warning" | "error"
  const notify = useCallback((message, severity = "success") => {
    setNotification({ message, severity, key: Date.now() });
  }, []);

  const handleClose = (event, reason) => {
    if (reason === "clickaway") return;
    setNotification(null);
  };

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar
        key={notification?.key}
        open={Boolean(notification)}
        autoHideDuration={5000}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
      >
        {notification ? (
          <Alert onClose={handleClose} severity={notification.severity} variant="filled" sx={{ width: "100%" }}>
            {notification.message}
          </Alert>
        ) : undefined}
      </Snackbar>
    </NotificationContext.Provider>
  );
};

export const useNotify = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error("useNotify must be used inside <NotificationProvider>");
  }
  return context.notify;
};
