import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import CompatibilityBadge from "../components/CompatibilityBadge";

const OwnerDashboard = () => {
  const [listings, setListings] = useState([]);
  const [interests, setInterests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [listingsRes, interestsRes] = await Promise.all([
        api.get("/listings/mine"),
        api.get("/interests/received"),
      ]);
      setListings(listingsRes.data.listings);
      setInterests(interestsRes.data.interests);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleMarkFilled = async (listingId) => {
    try {
      await api.patch(`/listings/${listingId}/mark-filled`);
      loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update listing");
    }
  };

  const handleDecision = async (interestId, decision) => {
    setActionError("");
    try {
      await api.patch(`/interests/${interestId}/decision`, { decision });
      loadData();
    } catch (err) {
      setActionError(err.response?.data?.message || "Failed to record decision");
    }
  };

  if (loading) return <div className="page-loading">Loading dashboard...</div>;

  return (
    <div className="page-container">
      <div className="dashboard-header">
        <h1>Owner Dashboard</h1>
        <Link to="/owner/new-listing" className="btn-primary-sm">+ Post New Listing</Link>
      </div>
      {error && <div className="alert-error">{error}</div>}

      <section>
        <h2>My Listings</h2>
        {listings.length === 0 ? (
          <p>You haven't posted any listings yet.</p>
        ) : (
          <div className="listing-table">
            {listings.map((l) => (
              <div key={l._id} className="listing-row">
                <div>
                  <strong>{l.title}</strong> — {l.location} — ₹{l.rent}/mo
                  {l.isFilled && <span className="status-pill status-filled">Filled</span>}
                </div>
                <div className="row-actions">
                  <Link to={`/listings/${l._id}`}>View</Link>
                  {!l.isFilled && (
                    <button className="btn-link" onClick={() => handleMarkFilled(l._id)}>
                      Mark as Filled
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2>Interest Requests Received</h2>
        {actionError && <div className="alert-error">{actionError}</div>}
        {interests.length === 0 ? (
          <p>No interest requests yet.</p>
        ) : (
          <div className="interest-list">
            {interests.map((interest) => (
              <div key={interest._id} className="interest-card">
                <div className="interest-main">
                  <strong>{interest.tenant?.name}</strong> is interested in{" "}
                  <strong>{interest.listing?.title}</strong>
                  <div className="interest-meta">{interest.tenant?.email} · {interest.tenant?.phone}</div>
                  <CompatibilityBadge
                    score={interest.compatibilityScore}
                    explanation={interest.compatibilityExplanation}
                    source={interest.scoreSource}
                  />
                </div>
                <div className="interest-actions">
                  <span className={`status-pill status-${interest.status}`}>{interest.status}</span>
                  {interest.status === "pending" && (
                    <>
                      <button className="btn-primary-sm" onClick={() => handleDecision(interest._id, "accepted")}>
                        Accept
                      </button>
                      <button className="btn-secondary-sm" onClick={() => handleDecision(interest._id, "declined")}>
                        Decline
                      </button>
                    </>
                  )}
                  {interest.status === "accepted" && (
                    <Link to={`/chat/${interest._id}`} className="btn-link">Open Chat</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default OwnerDashboard;
