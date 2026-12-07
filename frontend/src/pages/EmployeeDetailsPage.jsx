import { useState } from "react";
import { Link as RouterLink, useNavigate, useParams } from "react-router-dom";
import { Box, Button, Chip, Divider, Grid2 as Grid, Paper, Skeleton, Stack, Typography } from "@mui/material";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";

import ConfirmDialog from "../components/ConfirmDialog";
import EmployeeAvatar from "../components/EmployeeAvatar";
import PageHeader from "../components/PageHeader";
import QueryError from "../components/QueryError";
import { useNotify } from "../context/NotificationContext";
import { useDeleteEmployee, useEmployee } from "../hooks/useEmployees";
import { getErrorMessage } from "../utils/errors";
import { formatDate, formatSalary, fullName } from "../utils/format";

const Detail = ({ label, children }) => (
  <Grid size={{ xs: 12, sm: 6 }}>
    <Typography variant="overline" color="text.secondary">
      {label}
    </Typography>
    <Typography variant="body1" sx={{ fontWeight: 500, wordBreak: "break-word" }}>
      {children}
    </Typography>
  </Grid>
);

const EmployeeDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const { data: employee, isPending, error, refetch } = useEmployee(id);
  const deleteEmployee = useDeleteEmployee();
  const [confirmOpen, setConfirmOpen] = useState(false);

  if (isPending) {
    return (
      <>
        <PageHeader title="Employee details" backTo="/employees" />
        <Skeleton variant="rounded" height={360} />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Employee details" backTo="/employees" />
        <QueryError
          error={error}
          onRetry={refetch}
          notFoundMessage="This employee does not exist, or it belongs to another account."
        />
      </>
    );
  }

  const handleDelete = () => {
    deleteEmployee.mutate(employee._id, {
      onSuccess: () => {
        notify(`${fullName(employee)} was deleted.`);
        navigate("/employees", { replace: true });
      },
      onError: (err) => {
        setConfirmOpen(false);
        notify(getErrorMessage(err, "Could not delete the employee."), "error");
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Employee details"
        backTo="/employees"
        actions={
          <>
            <Button
              component={RouterLink}
              to={`/employees/${employee._id}/edit`}
              variant="contained"
              startIcon={<EditOutlinedIcon />}
            >
              Edit
            </Button>
            <Button color="error" variant="outlined" startIcon={<DeleteOutlineIcon />} onClick={() => setConfirmOpen(true)}>
              Delete
            </Button>
          </>
        }
      />

      <Paper sx={{ p: { xs: 2, sm: 4 } }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={3} alignItems="center">
          <EmployeeAvatar employee={employee} size={120} />
          <Box sx={{ textAlign: { xs: "center", sm: "left" } }}>
            <Typography variant="h5">{fullName(employee)}</Typography>
            <Typography color="text.secondary" sx={{ mb: 1 }}>
              {employee.position}
            </Typography>
            <Chip label={employee.department} color="primary" variant="outlined" size="small" />
          </Box>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Grid container spacing={3}>
          <Detail label="Email">{employee.email}</Detail>
          <Detail label="Salary">{formatSalary(employee.salary)}</Detail>
          <Detail label="Date of joining">{formatDate(employee.date_of_joining)}</Detail>
          <Detail label="Department">{employee.department}</Detail>
          <Detail label="Record created">{formatDate(employee.created_at)}</Detail>
          <Detail label="Last updated">{formatDate(employee.updated_at)}</Detail>
        </Grid>
      </Paper>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete employee?"
        message={`${fullName(employee)} will be permanently removed, along with their picture.`}
        loading={deleteEmployee.isPending}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
};

export default EmployeeDetailsPage;
