import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

// Login and signup pages: a user who is already logged in goes to the list.
const PublicOnlyRoute = () => {
  const { isAuthenticated } = useAuth();

  return isAuthenticated ? <Navigate to="/employees" replace /> : <Outlet />;
};

export default PublicOnlyRoute;
