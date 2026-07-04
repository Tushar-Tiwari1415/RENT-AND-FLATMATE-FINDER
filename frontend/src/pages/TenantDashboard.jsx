import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import CompatibilityBadge from "../components/CompatibilityBadge";

const TenantDashboard = () => {
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/interests/sent")
      .then((res) => setInterests(res.data.interests))
      .catch((err) => setError(err.response?.data?.message || "Failed to load your interests"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-loading">Loading...</div>;

  return (
    <div className="page-container">
      <h1>My Dashboard</h1>
      {error && <div className="alert-error">{error}</div>}
      <h2>Interests I've Sent</h2>
      {interests.length === 0 ? (
        <p>
          You haven't expressed interest in any listings yet. <Link to="/listings">Browse rooms</Link>
        </p>
      ) : (
        <div className="interest-list">
          {interests.map((interest) => (
            <div key={interest._id} className="interest-card">
              <div className="interest-main">
                <strong>{interest.listing?.title}</strong> — {interest.listing?.location}
                <div className="interest-meta">Owner: {interest.owner?.name}</div>
                <CompatibilityBadge
                  score={interest.compatibilityScore}
                  explanation={interest.compatibilityExplanation}
                  source={interest.scoreSource}
                />
              </div>
              <div className="interest-actions">
                <span className={`status-pill status-${interest.status}`}>{interest.status}</span>
                {interest.status === "accepted" && (
                  <Link to={`/chat/${interest._id}`} className="btn-link">Open Chat</Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TenantDashboard;
