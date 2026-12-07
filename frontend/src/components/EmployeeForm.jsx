import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Grid2 as Grid,
  InputAdornment,
  LinearProgress,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import PhotoCameraOutlinedIcon from "@mui/icons-material/PhotoCameraOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

import EmployeeAvatar from "./EmployeeAvatar";
import { toDateInputValue } from "../utils/format";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PICTURE_BYTES = 2 * 1024 * 1024;
const PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const EMPTY_VALUES = {
  first_name: "",
  last_name: "",
  email: "",
  position: "",
  department: "",
  salary: "",
  date_of_joining: "",
};

const toFormValues = (employee) =>
  employee
    ? {
        first_name: employee.first_name ?? "",
        last_name: employee.last_name ?? "",
        email: employee.email ?? "",
        position: employee.position ?? "",
        department: employee.department ?? "",
        salary: employee.salary ?? "",
        date_of_joining: toDateInputValue(employee.date_of_joining),
      }
    : EMPTY_VALUES;

// Mirrors the backend rules (express-validator + Mongoose) for quick feedback.
const validate = (values) => {
  const errors = {};
  const required = (field, label, max) => {
    const text = String(values[field]).trim();
    if (!text) errors[field] = `${label} is required`;
    else if (max && text.length > max) errors[field] = `${label} cannot exceed ${max} characters`;
  };

  required("first_name", "First name", 50);
  required("last_name", "Last name", 50);
  required("position", "Position", 100);
  required("department", "Department", 100);

  if (!values.email.trim()) errors.email = "Email is required";
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = "Enter a valid email address";

  if (values.salary === "" || values.salary === null) errors.salary = "Salary is required";
  else if (!Number.isFinite(Number(values.salary)) || Number(values.salary) < 0)
    errors.salary = "Salary must be a number of 0 or more";

  if (!values.date_of_joining) errors.date_of_joining = "Date of joining is required";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date_of_joining))
    errors.date_of_joining = "Use the format YYYY-MM-DD";

  return errors;
};

/**
 * Shared form for "Add employee" and "Edit employee".
 * onSubmit receives { values, picture, removePicture }.
 */
const EmployeeForm = ({
  employee,
  submitLabel,
  submitting,
  uploadProgress,
  serverError,
  serverFieldErrors,
  onSubmit,
  onCancel,
}) => {
  const [values, setValues] = useState(() => toFormValues(employee));
  const [fieldErrors, setFieldErrors] = useState({});
  const [picture, setPicture] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [removePicture, setRemovePicture] = useState(false);
  const [pictureError, setPictureError] = useState("");
  const fileInputRef = useRef(null);

  // Show field errors that came back from the server (400 Validation failed).
  useEffect(() => {
    if (serverFieldErrors && Object.keys(serverFieldErrors).length > 0) {
      setFieldErrors((current) => ({ ...current, ...serverFieldErrors }));
    }
  }, [serverFieldErrors]);

  // Free the temporary preview URL when it is replaced or the form closes.
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl]
  );

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
  };

  const handlePictureChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // allow choosing the same file again
    if (!file) return;

    // Checked again on the server; this just gives instant feedback.
    if (!PICTURE_TYPES.includes(file.type)) {
      setPictureError("Choose a JPEG, PNG or WEBP image.");
      return;
    }
    if (file.size > MAX_PICTURE_BYTES) {
      setPictureError("The image must be 2 MB or smaller.");
      return;
    }

    setPictureError("");
    setPicture(file);
    setRemovePicture(false);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleRemovePicture = () => {
    setPicture(null);
    setPreviewUrl(null);
    setPictureError("");
    setRemovePicture(Boolean(employee?.profile_picture));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const errors = validate(values);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    onSubmit({
      values: {
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        position: values.position.trim(),
        department: values.department.trim(),
        salary: Number(values.salary),
        date_of_joining: values.date_of_joining,
      },
      picture,
      removePicture,
    });
  };

  const hasCurrentPicture = Boolean(previewUrl || (employee?.profile_picture && !removePicture));
  const avatarEmployee = removePicture ? { ...employee, profile_picture: null } : employee;

  const field = (name, label, props = {}) => (
    <TextField
      name={name}
      label={label}
      value={values[name]}
      onChange={handleChange}
      fullWidth
      required
      disabled={submitting}
      {...props}
      error={Boolean(fieldErrors[name])}
      helperText={fieldErrors[name] || props.helperText}
    />
  );

  return (
    <Paper component="form" noValidate onSubmit={handleSubmit} sx={{ p: { xs: 2, sm: 4 } }}>
      {serverError && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {serverError}
        </Alert>
      )}

      {/* Profile picture */}
      <Stack direction={{ xs: "column", sm: "row" }} spacing={3} alignItems="center" sx={{ mb: 4 }}>
        <EmployeeAvatar
          employee={{ ...avatarEmployee, first_name: values.first_name, last_name: values.last_name }}
          src={previewUrl}
          size={96}
        />
        <Box>
          <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
            Profile picture
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
            JPEG, PNG or WEBP, up to 2 MB.
          </Typography>
          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              startIcon={<PhotoCameraOutlinedIcon />}
              onClick={() => fileInputRef.current?.click()}
              disabled={submitting}
            >
              {hasCurrentPicture ? "Change picture" : "Upload picture"}
            </Button>
            {hasCurrentPicture && (
              <Button color="error" startIcon={<DeleteOutlineIcon />} onClick={handleRemovePicture} disabled={submitting}>
                Remove
              </Button>
            )}
          </Stack>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={handlePictureChange}
          />
          {picture && (
            <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
              Selected: {picture.name} ({Math.ceil(picture.size / 1024)} KB)
            </Typography>
          )}
          {pictureError && (
            <Typography variant="caption" color="error" sx={{ display: "block", mt: 1 }}>
              {pictureError}
            </Typography>
          )}
        </Box>
      </Stack>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, sm: 6 }}>{field("first_name", "First name", { autoFocus: !employee })}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>{field("last_name", "Last name")}</Grid>
        <Grid size={12}>{field("email", "Email", { type: "email" })}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>{field("position", "Position")}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>{field("department", "Department")}</Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          {field("salary", "Salary", {
            type: "number",
            slotProps: {
              input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
              htmlInput: { min: 0, step: "any" },
            },
          })}
        </Grid>
        <Grid size={{ xs: 12, sm: 6 }}>
          {field("date_of_joining", "Date of joining", {
            type: "date",
            slotProps: { inputLabel: { shrink: true } },
          })}
        </Grid>
      </Grid>

      {submitting && picture && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="caption" color="text.secondary">
            Uploading picture… {uploadProgress || 0}%
          </Typography>
          <LinearProgress variant="determinate" value={uploadProgress || 0} />
        </Box>
      )}

      <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 4 }}>
        <Button onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" variant="contained" disabled={submitting}>
          {submitting ? "Saving…" : submitLabel}
        </Button>
      </Stack>
    </Paper>
  );
};

export default EmployeeForm;
