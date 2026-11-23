import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import LoadingIndicator from './LoadingIndicator.jsx';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingIndicator label="Checking your session..." />;
  }

  // This protects the browser view; backend routes must still use authenticate.
  return user ? <Outlet /> : <Navigate replace to="/login" />;
}
