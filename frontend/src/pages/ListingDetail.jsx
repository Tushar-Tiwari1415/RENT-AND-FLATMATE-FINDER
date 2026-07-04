import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import CompatibilityBadge from "../components/CompatibilityBadge";

const ListingDetail = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get(`/listings/${id}`)
      .then((res) => setListing(res.data.listing))
      .catch((err) => setError(err.response?.data?.message || "Failed to load listing"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleExpressInterest = async () => {
    setSubmitting(true);
    setError("");
    setSuccess("");
    try {
      await api.post("/interests", { listingId: id });
      setSuccess("Interest sent! The owner will be notified and you'll hear back soon.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to express interest");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="page-loading">Loading...</div>;
  if (!listing) return <div className="page-container">{error || "Listing not found"}</div>;

  return (
    <div className="page-container">
      <div className="listing-detail">
        <div className="listing-detail-photos">
          {listing.photos?.length ? (
            listing.photos.map((p, i) => <img key={i} src={p} alt={`${listing.title} ${i}`} />)
          ) : (
            <div className="photo-placeholder large">No photos</div>
          )}
        </div>
        <div className="listing-detail-info">
          <h1>{listing.title}</h1>
          <p className="listing-location">📍 {listing.location}</p>
          <p className="listing-rent-large">₹{listing.rent.toLocaleString()}/month</p>
          <ul className="listing-facts">
            <li><strong>Room type:</strong> {listing.roomType}</li>
            <li><strong>Furnishing:</strong> {listing.furnishingStatus}</li>
            <li><strong>Available from:</strong> {new Date(listing.availableFrom).toLocaleDateString()}</li>
            <li><strong>Posted by:</strong> {listing.owner?.name}</li>
          </ul>
          {listing.description && <p className="listing-description">{listing.description}</p>}

          {listing.compatibilityScore !== undefined && listing.compatibilityScore !== null && (
            <CompatibilityBadge
              score={listing.compatibilityScore}
              explanation={listing.compatibilityExplanation}
              source={listing.scoreSource}
            />
          )}

          {error && <div className="alert-error">{error}</div>}
          {success && <div className="alert-success">{success}</div>}

          {user?.role === "tenant" && !listing.isFilled && (
            <button className="btn-primary" onClick={handleExpressInterest} disabled={submitting}>
              {submitting ? "Sending..." : "Express Interest"}
            </button>
          )}
          {!user && (
            <button className="btn-primary" onClick={() => navigate("/login")}>
              Log in to express interest
            </button>
          )}
          {listing.isFilled && <div className="alert-info">This room has already been filled.</div>}
        </div>
      </div>
    </div>
  );
};

export default ListingDetail;
