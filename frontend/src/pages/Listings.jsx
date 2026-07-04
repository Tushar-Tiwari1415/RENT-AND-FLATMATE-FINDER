import { useEffect, useState } from "react";
import api from "../api/axios";
import ListingCard from "../components/ListingCard";
import { useAuth } from "../context/AuthContext";

const Listings = () => {
  const { user } = useAuth();
  const [listings, setListings] = useState([]);
  const [ranked, setRanked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ location: "", minRent: "", maxRent: "", roomType: "" });
  const [error, setError] = useState("");

  const fetchListings = async () => {
    setLoading(true);
    setError("");
    try {
      const params = {};
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params[k] = v;
      });
      const res = await api.get("/listings", { params });
      setListings(res.data.listings);
      setRanked(res.data.ranked);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load listings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterChange = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    fetchListings();
  };

  return (
    <div className="page-container">
      <h1>Browse Rooms</h1>
      {user?.role === "tenant" && !ranked && (
        <div className="alert-info">
          Complete your tenant profile to see AI-powered compatibility scores and ranked matches.
        </div>
      )}

      <form className="filter-bar" onSubmit={handleFilterSubmit}>
        <input
          type="text"
          name="location"
          placeholder="Location"
          value={filters.location}
          onChange={handleFilterChange}
        />
        <input
          type="number"
          name="minRent"
          placeholder="Min rent"
          value={filters.minRent}
          onChange={handleFilterChange}
        />
        <input
          type="number"
          name="maxRent"
          placeholder="Max rent"
          value={filters.maxRent}
          onChange={handleFilterChange}
        />
        <select name="roomType" value={filters.roomType} onChange={handleFilterChange}>
          <option value="">Any room type</option>
          <option value="single">Single</option>
          <option value="shared">Shared</option>
          <option value="1bhk">1BHK</option>
          <option value="2bhk">2BHK</option>
          <option value="studio">Studio</option>
        </select>
        <button className="btn-primary-sm" type="submit">Filter</button>
      </form>

      {error && <div className="alert-error">{error}</div>}
      {loading ? (
        <div className="page-loading">Loading listings...</div>
      ) : listings.length === 0 ? (
        <p>No listings found matching your criteria.</p>
      ) : (
        <div className="listing-grid">
          {listings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Listings;
