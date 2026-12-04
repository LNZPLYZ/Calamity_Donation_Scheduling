import { Outlet, useLocation } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AppLayout() {
  const location = useLocation();
  const { user } = useAuth();
  const isAuthPage = ['/login', '/signup'].includes(location.pathname);
  const isGuestHome = location.pathname === '/' && !user;
  const isWorkspace = Boolean(user) && !isAuthPage;

  return (
    <>
      {!isAuthPage && !isGuestHome && <Navbar />}
      {isWorkspace ? (
        <main className="workspace-main">
          <Outlet />
        </main>
      ) : (
        <Outlet />
      )}
    </>
  );
}
