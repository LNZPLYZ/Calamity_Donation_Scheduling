import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import LoadingIndicator from "./LoadingIndicator.jsx";

export default function RoleProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingIndicator label="Checking your session..." />;
  }

  if (!user) {
    return <Navigate replace to="/login" state={{ from: location }} />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate replace to="/dashboard" />;
  }

  return <Outlet />;
}
