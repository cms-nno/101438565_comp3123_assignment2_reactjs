import { useState } from "react";
import { Link as RouterLink, useLocation, useNavigate } from "react-router-dom";
import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";

import AuthCard from "../components/AuthCard";
import PasswordField from "../components/PasswordField";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../utils/errors";

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Message passed by a redirect, e.g. "session expired" or "account created".
  const infoMessage = location.state?.message;
  const redirectTo = location.state?.from?.pathname || "/employees";

  const [values, setValues] = useState({ identifier: "", password: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const validate = () => {
    const errors = {};
    if (!values.identifier.trim()) errors.identifier = "Enter your username or email";
    if (!values.password) errors.password = "Enter your password";
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      await login(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      // 401 = wrong credentials, 429 = too many attempts, no response = server down.
      setError(getErrorMessage(err, "Login failed. Please try again."));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Welcome back" subtitle="Log in to manage your employees.">
      {infoMessage && !error && (
        <Alert severity="info" sx={{ mb: 2 }}>
          {infoMessage}
        </Alert>
      )}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box component="form" noValidate onSubmit={handleSubmit}>
        <TextField
          label="Username or email"
          name="identifier"
          value={values.identifier}
          onChange={handleChange}
          error={Boolean(fieldErrors.identifier)}
          helperText={fieldErrors.identifier}
          autoComplete="username"
          autoFocus
          fullWidth
          margin="normal"
        />
        <PasswordField
          label="Password"
          name="password"
          value={values.password}
          onChange={handleChange}
          error={Boolean(fieldErrors.password)}
          helperText={fieldErrors.password}
          autoComplete="current-password"
        />

        <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} sx={{ mt: 3, mb: 2 }}>
          {submitting ? "Logging in…" : "Log in"}
        </Button>
      </Box>

      <Typography variant="body2" align="center">
        No account yet?{" "}
        <Link component={RouterLink} to="/signup">
          Sign up
        </Link>
      </Typography>
    </AuthCard>
  );
};

export default LoginPage;
