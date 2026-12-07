import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import EmployeeForm from "../components/EmployeeForm";
import PageHeader from "../components/PageHeader";
import { useNotify } from "../context/NotificationContext";
import { useSaveEmployee } from "../hooks/useEmployees";
import { getErrorMessage, getFieldErrors } from "../utils/errors";

const AddEmployeePage = () => {
  const navigate = useNavigate();
  const notify = useNotify();
  const saveEmployee = useSaveEmployee();
  const [uploadProgress, setUploadProgress] = useState(0);

  const error = saveEmployee.error;
  const serverError = error && !error.savedEmployee ? getErrorMessage(error) : "";
  const serverFieldErrors = useMemo(() => getFieldErrors(error), [error]);

  const handleSubmit = (data) => {
    setUploadProgress(0);

    saveEmployee.mutate(
      { ...data, onUploadProgress: setUploadProgress },
      {
        onSuccess: (employee) => {
          notify(`${employee.first_name} ${employee.last_name} was added.`);
          navigate(`/employees/${employee._id}`);
        },
        onError: (err) => {
          // The employee was created but the picture upload failed.
          if (err.savedEmployee) {
            notify(`Employee saved, but the picture was not uploaded: ${getErrorMessage(err)}`, "warning");
            navigate(`/employees/${err.savedEmployee._id}/edit`);
          }
        },
      }
    );
  };

  return (
    <>
      <PageHeader title="Add employee" subtitle="Fill in the employee's details." backTo="/employees" />
      <EmployeeForm
        submitLabel="Add employee"
        submitting={saveEmployee.isPending}
        uploadProgress={uploadProgress}
        serverError={serverError}
        serverFieldErrors={serverFieldErrors}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/employees")}
      />
    </>
  );
};

export default AddEmployeePage;
