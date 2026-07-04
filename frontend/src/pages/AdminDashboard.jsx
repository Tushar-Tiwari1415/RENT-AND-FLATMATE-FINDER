import { useEffect, useState } from "react";
import api from "../api/axios";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [tab, setTab] = useState("overview");
  const [error, setError] = useState("");

  const loadAll = async () => {
    try {
      const [activityRes, usersRes, listingsRes] = await Promise.all([
        api.get("/admin/activity"),
        api.get("/admin/users"),
        api.get("/admin/listings"),
      ]);
      setStats(activityRes.data);
      setUsers(usersRes.data.users);
      setListings(listingsRes.data.listings);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load admin data");
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleActive = async (userId) => {
    await api.patch(`/admin/users/${userId}/toggle-active`);
    loadAll();
  };

  const removeListing = async (listingId) => {
    await api.delete(`/admin/listings/${listingId}`);
    loadAll();
  };

  if (error) return <div className="page-container">{error}</div>;
  if (!stats) return <div className="page-loading">Loading admin dashboard...</div>;

  return (
    <div className="page-container">
      <h1>Admin Dashboard</h1>

      <div className="tabs">
        <button className={tab === "overview" ? "tab active" : "tab"} onClick={() => setTab("overview")}>Overview</button>
        <button className={tab === "users" ? "tab active" : "tab"} onClick={() => setTab("users")}>Users</button>
        <button className={tab === "listings" ? "tab active" : "tab"} onClick={() => setTab("listings")}>Listings</button>
      </div>

      {tab === "overview" && (
        <div>
          <div className="stat-grid">
            <div className="stat-box"><div className="stat-num">{stats.stats.userCount}</div><div>Total Users</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.tenantCount}</div><div>Tenants</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.ownerCount}</div><div>Owners</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.listingCount}</div><div>Listings</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.filledCount}</div><div>Filled</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.interestCount}</div><div>Interests Sent</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.acceptedCount}</div><div>Accepted</div></div>
            <div className="stat-box"><div className="stat-num">{stats.stats.messageCount}</div><div>Messages Sent</div></div>
          </div>
          <h2>Recent Interest Activity</h2>
          <ul>
            {stats.recentInterests.map((i) => (
              <li key={i._id}>
                {i.tenant?.name} → {i.listing?.title} ({i.status}, score: {i.compatibilityScore})
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === "users" && (
        <div className="listing-table">
          {users.map((u) => (
            <div key={u._id} className="listing-row">
              <div>
                <strong>{u.name}</strong> ({u.role}) — {u.email}
                {!u.isActive && <span className="status-pill status-declined">Deactivated</span>}
              </div>
              <button className="btn-link" onClick={() => toggleActive(u._id)}>
                {u.isActive ? "Deactivate" : "Activate"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "listings" && (
        <div className="listing-table">
          {listings.map((l) => (
            <div key={l._id} className="listing-row">
              <div>
                <strong>{l.title}</strong> — {l.location} — ₹{l.rent}/mo — Owner: {l.owner?.name}
                {l.isFilled && <span className="status-pill status-filled">Filled</span>}
              </div>
              <button className="btn-link" onClick={() => removeListing(l._id)}>Remove</button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
