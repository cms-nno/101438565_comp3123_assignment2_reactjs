import axiosClient from "./axiosClient";

// Each function maps to one backend endpoint. All of them are protected:
// the Axios request interceptor adds the JWT automatically.

// GET /emp/employees
export const fetchEmployees = async () => {
  const { data } = await axiosClient.get("/emp/employees");
  return data;
};

// GET /emp/employees/search?department=...&position=...
export const searchEmployees = async ({ department, position }) => {
  const params = {};
  if (department) params.department = department;
  if (position) params.position = position;

  const { data } = await axiosClient.get("/emp/employees/search", { params });
  return data;
};

// GET /emp/employees/:eid
export const fetchEmployee = async (id) => {
  const { data } = await axiosClient.get(`/emp/employees/${id}`);
  return data;
};

// POST /emp/employees
export const createEmployee = async (employee) => {
  const { data } = await axiosClient.post("/emp/employees", employee);
  return data;
};

// PUT /emp/employees/:eid
export const updateEmployee = async (id, employee) => {
  const { data } = await axiosClient.put(`/emp/employees/${id}`, employee);
  return data;
};

// DELETE /emp/employees?eid=...
export const deleteEmployee = async (id) => {
  await axiosClient.delete("/emp/employees", { params: { eid: id } });
};

// POST /emp/employees/:eid/picture  (multipart/form-data)
// No Content-Type is set by hand: the browser adds
// "multipart/form-data; boundary=..." itself when the body is FormData.
export const uploadEmployeePicture = async (id, file, onProgress) => {
  const formData = new FormData();
  formData.append("profile_picture", file);

  const { data } = await axiosClient.post(`/emp/employees/${id}/picture`, formData, {
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });

  return data;
};

// DELETE /emp/employees/:eid/picture
export const deleteEmployeePicture = async (id) => {
  const { data } = await axiosClient.delete(`/emp/employees/${id}/picture`);
  return data;
};
