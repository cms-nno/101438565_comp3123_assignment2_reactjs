import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext";

/**
 * Guards private pages. Without a token the user is redirected to /login,
 * and the page they wanted is remembered so they return there after login.
 *
 * This only controls what the UI shows. The real protection is on the
 * server: every employee endpoint checks the JWT and the owner.
 */
const ProtectedRoute = () => {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
