
import { NavLink, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useAuth } from "../../context/AuthContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const role = user?.role?.toLowerCase();
  const roleLabel = user?.role || "";
  const currentLocation =
    location.pathname === "/dashboard"
      ? "Overview"
      : location.pathname === "/profile"
        ? "My profile"
        : location.pathname === "/donations/create"
          ? "New donation"
          : location.pathname === "/donations/mine"
            ? "My donations"
            : location.pathname === "/admin/donations"
              ? "All donations"
              : location.pathname === "/admin/users"
                ? "Users & roles"
                : location.pathname === "/volunteer/pickups"
                  ? "Pickup tasks"
                  : location.pathname === "/receiver/dashboard"
                    ? "Receiving queue"
                    : location.pathname.startsWith("/receiver/verify")
                      ? "Verify receipt"
                      : location.pathname.startsWith("/receiver/receipts")
                        ? "Receipt history"
                        : "Workspace";

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <>
      {user ? (
        <>
          <aside
            className={`workspace-sidebar${mobileMenuOpen ? " mobile-menu-open" : ""}`}
            aria-label="Main navigation"
          >
            <NavLink className="workspace-brand" to="/dashboard" aria-label="Relief home">
              <span className="workspace-brand-mark" aria-hidden="true">
                <span>+</span>
              </span>
              <span>
                <strong>relief</strong>
                <small>DONATION &amp; PICKUP</small>
              </span>
            </NavLink>

            <button
              type="button"
              className="workspace-mobile-toggle"
              aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="workspace-navigation"
              onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>

            <p className="workspace-menu-label">WORKSPACE</p>
            <nav
              className="workspace-nav"
              id="workspace-navigation"
              onClick={() => setMobileMenuOpen(false)}
            >
              {role === "donor" && (
                <>
                  <NavLink to="/dashboard"><span aria-hidden="true">▦</span>Overview</NavLink>
                  <NavLink to="/donations/create"><span aria-hidden="true">＋</span>New donation</NavLink>
                  <NavLink to="/donations/mine"><span aria-hidden="true">▰</span>My donations</NavLink>
                </>
              )}
              {role === "receiver" && (
                <>
                  <NavLink to="/receiver/dashboard"><span aria-hidden="true">▦</span>Overview</NavLink>
                  <NavLink to="/receiver/verify"><span aria-hidden="true">✓</span>Verify receipts</NavLink>
                  <NavLink to="/receiver/receipts"><span aria-hidden="true">▣</span>Receipt history</NavLink>
                </>
              )}
              {role === "administrator" && (
                <>
                  <NavLink to="/dashboard"><span aria-hidden="true">▦</span>Overview</NavLink>
                  <NavLink to="/admin/users"><span aria-hidden="true">♙</span>Users &amp; roles</NavLink>
                  <NavLink to="/admin/calamities"><span aria-hidden="true">⚑</span>Calamities</NavLink>
                  <NavLink to="/admin/donations"><span aria-hidden="true">▰</span>All donations</NavLink>
                  <NavLink to="/admin/donations/mine"><span aria-hidden="true">▣</span>My donations</NavLink>
                  <NavLink to="/donations/create"><span aria-hidden="true">＋</span>New donation</NavLink>
                  <NavLink to="/admin/pickups"><span aria-hidden="true">▱</span>Schedule Pickups</NavLink>
                  <NavLink to="/volunteer/pickups"><span aria-hidden="true">↗</span>Pickup tasks</NavLink>
                  <NavLink to="/receiver/dashboard"><span aria-hidden="true">✓</span>Receiving queue</NavLink>
                  <NavLink to="/receiver/verify"><span aria-hidden="true">✓</span>Verify receipt</NavLink>
                  <NavLink to="/receiver/receipts"><span aria-hidden="true">▣</span>Receipt history</NavLink>
                  <NavLink to="/admin/reports"><span aria-hidden="true">▥</span>Reports</NavLink>
                </>
              )}
              {role === "volunteer" && (
                <>
                  <NavLink to="/dashboard"><span aria-hidden="true">▦</span>Overview</NavLink>
                  <NavLink to="/volunteer/pickups"><span aria-hidden="true">▱</span>Donation Pickups</NavLink>
                </>
              )}
            </nav>

            <div className="workspace-sidebar-bottom">
              <NavLink className="workspace-profile-link" to="/profile">
                <span aria-hidden="true">♙</span>
                My profile
              </NavLink>
              <button type="button" className="workspace-signout" onClick={logout}>
                <span aria-hidden="true">↩</span>
                Sign out
              </button>
            </div>
          </aside>

          <header className="workspace-topbar">
            <div>
              <span>Workspace</span>
              <b>/</b>
              <strong>{currentLocation}</strong>
            </div>
            <div className="workspace-role-pill" aria-label={`${roleLabel} workspace`}>
              {roleLabel}
            </div>
          </header>
        </>
      ) : (
        <header className="site-header">
          <nav aria-label="Main navigation" className="navbar">
            <NavLink className="brand" to="/">Calamity Donation Management and Pickup Scheduling System</NavLink>
            <NavLink className="nav-link" end to="/">Home</NavLink>
            <NavLink className="nav-link" to="/login">Sign in</NavLink>
            <NavLink className="nav-link" to="/signup">Sign up</NavLink>
          </nav>
        </header>
      )}
    </>
  );
}
