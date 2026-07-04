import { Link } from "react-router-dom";
import CompatibilityBadge from "./CompatibilityBadge";

const ListingCard = ({ listing }) => {
  const photo = listing.photos?.[0];

  return (
    <div className="listing-card">
      <div className="listing-photo">
        {photo ? <img src={photo} alt={listing.title} /> : <div className="photo-placeholder">No photo</div>}
      </div>
      <div className="listing-body">
        <h3>{listing.title}</h3>
        <p className="listing-location">📍 {listing.location}</p>
        <p className="listing-rent">₹{listing.rent.toLocaleString()}/mo</p>
        <p className="listing-meta">
          {listing.roomType} • {listing.furnishingStatus} • Available {new Date(listing.availableFrom).toLocaleDateString()}
        </p>
        {listing.compatibilityScore !== undefined && listing.compatibilityScore !== null && (
          <CompatibilityBadge
            score={listing.compatibilityScore}
            explanation={listing.compatibilityExplanation}
            source={listing.scoreSource}
          />
        )}
        {listing.interestStatus && (
          <span className={`status-pill status-${listing.interestStatus}`}>{listing.interestStatus}</span>
        )}
        <Link to={`/listings/${listing._id}`} className="btn-primary-sm view-btn">
          View Details
        </Link>
      </div>
    </div>
  );
};

export default ListingCard;
