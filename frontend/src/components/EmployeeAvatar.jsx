import { Avatar } from "@mui/material";

import { getPictureUrl } from "../api/axiosClient";

// Shows the uploaded picture, or the employee's initials if there is none.
const EmployeeAvatar = ({ employee, size = 40, src }) => {
  const initials = `${employee?.first_name?.[0] || ""}${employee?.last_name?.[0] || ""}`.toUpperCase();

  return (
    <Avatar
      src={src || getPictureUrl(employee?.profile_picture) || undefined}
      alt={`${employee?.first_name || ""} ${employee?.last_name || ""}`.trim() || "Employee"}
      sx={{ width: size, height: size, fontSize: size * 0.4, bgcolor: "secondary.main" }}
    >
      {initials || "?"}
    </Avatar>
  );
};

export default EmployeeAvatar;
