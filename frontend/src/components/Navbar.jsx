import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        🏠 Rent & Flatmate Finder
      </Link>
      <div className="nav-links">
        <Link to="/listings">Browse</Link>
        {user?.role === "owner" && <Link to="/owner/dashboard">My Listings</Link>}
        {user?.role === "owner" && <Link to="/owner/new-listing">Post Listing</Link>}
        {user?.role === "tenant" && <Link to="/tenant/dashboard">My Dashboard</Link>}
        {user?.role === "tenant" && <Link to="/tenant/profile">My Profile</Link>}
        {(user?.role === "owner" || user?.role === "tenant") && <Link to="/chat">Chats</Link>}
        {user?.role === "admin" && <Link to="/admin">Admin</Link>}

        {user ? (
          <>
            <span className="user-pill">{user.name} ({user.role})</span>
            <button className="btn-link" onClick={handleLogout}>Logout</button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register" className="btn-primary-sm">Sign Up</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
