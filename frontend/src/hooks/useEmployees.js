import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  createEmployee,
  deleteEmployee,
  deleteEmployeePicture,
  fetchEmployee,
  fetchEmployees,
  searchEmployees,
  updateEmployee,
  uploadEmployeePicture,
} from "../api/employeeApi";

// TanStack Query caches server data under "query keys".
// Every employee query starts with "employees", so invalidating
// ["employees"] after a change refreshes the list, searches and details.
export const employeeKeys = {
  all: ["employees"],
  list: (filters) => ["employees", "list", filters],
  detail: (id) => ["employees", "detail", id],
};

// List or search, depending on whether a filter is set.
export const useEmployeeList = ({ department = "", position = "" }) => {
  const isSearch = Boolean(department || position);

  return useQuery({
    queryKey: employeeKeys.list({ department, position }),
    queryFn: () =>
      isSearch ? searchEmployees({ department, position }) : fetchEmployees(),
    placeholderData: (previous) => previous,
  });
};

export const useEmployee = (id) =>
  useQuery({
    queryKey: employeeKeys.detail(id),
    queryFn: () => fetchEmployee(id),
    enabled: Boolean(id),
  });

/**
 * Save an employee (create or update) and then handle the picture:
 *   picture: File   -> upload it
 *   removePicture   -> delete the current picture
 * If the record saves but the picture fails, the error is marked with
 * savedEmployee so the page can still tell the user what happened.
 */
export const useSaveEmployee = (id) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ values, picture, removePicture, onUploadProgress }) => {
      let employee = id ? await updateEmployee(id, values) : await createEmployee(values);

      try {
        if (picture) {
          employee = await uploadEmployeePicture(employee._id, picture, onUploadProgress);
        } else if (removePicture && employee.profile_picture) {
          employee = await deleteEmployeePicture(employee._id);
        }
      } catch (pictureError) {
        pictureError.savedEmployee = employee;
        throw pictureError;
      }

      return employee;
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: employeeKeys.all }),
  });
};

export const useDeleteEmployee = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteEmployee(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: employeeKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: employeeKeys.all });
    },
  });
};
