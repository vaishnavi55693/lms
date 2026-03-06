import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../state/AuthContext";

export default function Layout({ children }) {
  const { user, isAuthenticated, logout } = useAuth();
  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/">
          LearnTube LMS
        </Link>
        <nav className="nav">
          <NavLink to="/">Courses</NavLink>
          {isAuthenticated ? (
            <>
              <span className="user-chip">
                {user.name} ({user.role})
              </span>
              <button className="secondary-btn" onClick={logout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login">Login</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </nav>
      </header>
      <main className="page">{children}</main>
    </div>
  );
}
