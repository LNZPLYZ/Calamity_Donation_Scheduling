
import { NavLink } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const role = user?.role?.toLowerCase();

  return (
    <header className="site-header">
      <nav aria-label="Main navigation" className="navbar">
        <NavLink className="brand" to="/">
          Calamity Donation Management and Pickup Scheduling System
        </NavLink>

        <NavLink className="nav-link" end to="/">
          Home
        </NavLink>

        {user ? (
          <>
            <NavLink className="nav-link" to="/dashboard">
              Dashboard
            </NavLink>

            {/* Receiver navigation */}
            {role === "receiver" && (
              <NavLink className="nav-link" to="/receiver/my-requests">
                My Requests
              </NavLink>
            )}

            {/* Donor navigation */}
            {role === "donor" && (
              <NavLink className="nav-link" to="/donations/mine">
                My Donations
              </NavLink>
            )}

            <button className="nav-button" onClick={logout} type="button">
              Sign out
            </button>
          </>
        ) : (
          <>
            <NavLink className="nav-link" to="/login">
              Sign in
            </NavLink>

            <NavLink className="nav-link" to="/signup">
              Sign up
            </NavLink>
          </>
        )}
      </nav>
    </header>
  );
}
