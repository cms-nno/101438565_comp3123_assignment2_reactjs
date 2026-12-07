import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Skeleton } from "@mui/material";

import EmployeeForm from "../components/EmployeeForm";
import PageHeader from "../components/PageHeader";
import QueryError from "../components/QueryError";
import { useNotify } from "../context/NotificationContext";
import { useEmployee, useSaveEmployee } from "../hooks/useEmployees";
import { getErrorMessage, getFieldErrors } from "../utils/errors";
import { fullName } from "../utils/format";

const EditEmployeePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useNotify();
  const { data: employee, isPending, error: loadError, refetch } = useEmployee(id);
  const saveEmployee = useSaveEmployee(id);
  const [uploadProgress, setUploadProgress] = useState(0);

  const error = saveEmployee.error;
  const serverError = error && !error.savedEmployee ? getErrorMessage(error) : "";
  const serverFieldErrors = useMemo(() => getFieldErrors(error), [error]);

  if (isPending) {
    return (
      <>
        <PageHeader title="Edit employee" backTo="/employees" />
        <Skeleton variant="rounded" height={480} />
      </>
    );
  }

  if (loadError) {
    return (
      <>
        <PageHeader title="Edit employee" backTo="/employees" />
        <QueryError
          error={loadError}
          onRetry={refetch}
          notFoundMessage="This employee does not exist, or it belongs to another account."
        />
      </>
    );
  }

  const handleSubmit = (data) => {
    setUploadProgress(0);

    saveEmployee.mutate(
      { ...data, onUploadProgress: setUploadProgress },
      {
        onSuccess: (saved) => {
          notify(`${fullName(saved)} was updated.`);
          navigate(`/employees/${saved._id}`);
        },
        onError: (err) => {
          if (err.savedEmployee) {
            notify(`Details saved, but the picture change failed: ${getErrorMessage(err)}`, "warning");
            navigate(`/employees/${err.savedEmployee._id}`);
          }
        },
      }
    );
  };

  return (
    <>
      <PageHeader title="Edit employee" subtitle={fullName(employee)} backTo="/employees" />
      <EmployeeForm
        key={employee._id}
        employee={employee}
        submitLabel="Save changes"
        submitting={saveEmployee.isPending}
        uploadProgress={uploadProgress}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/employees/${employee._id}`)}
      />
    </>
  );
};

export default EditEmployeePage;
