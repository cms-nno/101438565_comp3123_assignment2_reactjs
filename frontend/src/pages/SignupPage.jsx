import { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import { Alert, Box, Button, Link, TextField, Typography } from "@mui/material";

import AuthCard from "../components/AuthCard";
import PasswordField from "../components/PasswordField";
import { signupRequest } from "../api/authApi";
import { getErrorMessage, getFieldErrors } from "../utils/errors";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/;

// Same rules as the backend validators, so most mistakes are caught
// before a request is sent. The server still validates everything.
const validate = (values) => {
  const errors = {};
  const username = values.username.trim();

  if (!username) errors.username = "Username is required";
  else if (username.length < 3 || username.length > 30)
    errors.username = "Username must be between 3 and 30 characters";
  else if (!USERNAME_PATTERN.test(username))
    errors.username = "Use only letters, numbers, underscores, dots and hyphens";

  if (!values.email.trim()) errors.email = "Email is required";
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = "Enter a valid email address";

  if (!values.password) errors.password = "Password is required";
  else if (values.password.length < 8 || values.password.length > 72)
    errors.password = "Password must be between 8 and 72 characters";
  else if (!values.password.trim()) errors.password = "Password cannot be only spaces";

  if (values.confirmPassword !== values.password) errors.confirmPassword = "Passwords do not match";

  return errors;
};

const SignupPage = () => {
  const navigate = useNavigate();
  const [values, setValues] = useState({ username: "", email: "", password: "", confirmPassword: "" });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await signupRequest({
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
      });

      navigate("/login", {
        replace: true,
        state: { message: "Account created. You can now log in." },
      });
    } catch (err) {
      // 409 = username/email taken, 400 = validation, 429 = rate limit.
      setFieldErrors(getFieldErrors(err));
      setError(getErrorMessage(err, "Sign up failed. Please try again."));
      setSubmitting(false);
    }
  };

  return (
    <AuthCard title="Create an account" subtitle="Each account manages its own list of employees.">
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Box component="form" noValidate onSubmit={handleSubmit}>
        <TextField
          label="Username"
          name="username"
          value={values.username}
          onChange={handleChange}
          error={Boolean(fieldErrors.username)}
          helperText={fieldErrors.username || "3–30 characters: letters, numbers, _ . -"}
          autoComplete="username"
          autoFocus
          fullWidth
          margin="normal"
        />
        <TextField
          label="Email"
          name="email"
          type="email"
          value={values.email}
          onChange={handleChange}
          error={Boolean(fieldErrors.email)}
          helperText={fieldErrors.email}
          autoComplete="email"
          fullWidth
          margin="normal"
        />
        <PasswordField
          label="Password"
          name="password"
          value={values.password}
          onChange={handleChange}
          error={Boolean(fieldErrors.password)}
          helperText={fieldErrors.password || "At least 8 characters"}
          autoComplete="new-password"
        />
        <PasswordField
          label="Confirm password"
          name="confirmPassword"
          value={values.confirmPassword}
          onChange={handleChange}
          error={Boolean(fieldErrors.confirmPassword)}
          helperText={fieldErrors.confirmPassword}
          autoComplete="new-password"
        />

        <Button type="submit" variant="contained" size="large" fullWidth disabled={submitting} sx={{ mt: 3, mb: 2 }}>
          {submitting ? "Creating account…" : "Sign up"}
        </Button>
      </Box>

      <Typography variant="body2" align="center">
        Already have an account?{" "}
        <Link component={RouterLink} to="/login">
          Log in
        </Link>
      </Typography>
    </AuthCard>
  );
};

export default SignupPage;
