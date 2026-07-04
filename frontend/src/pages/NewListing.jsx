import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";

const NewListing = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    location: "",
    rent: "",
    availableFrom: "",
    roomType: "single",
    furnishingStatus: "unfurnished",
    description: "",
  });
  const [photoFiles, setPhotoFiles] = useState([]);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      let photos = [];
      if (photoFiles.length > 0) {
        const formData = new FormData();
        photoFiles.forEach((f) => formData.append("photos", f));
        const uploadRes = await api.post("/listings/upload-photos", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        photos = uploadRes.data.urls;
      }

      await api.post("/listings", { ...form, rent: Number(form.rent), photos });
      navigate("/owner/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create listing");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page-container narrow">
      <h1>Post a Room Listing</h1>
      <form className="form-card" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}

        <label>Title</label>
        <input type="text" name="title" value={form.title} onChange={handleChange} required />

        <label>Location</label>
        <input type="text" name="location" value={form.location} onChange={handleChange} required />

        <label>Rent (per month)</label>
        <input type="number" name="rent" value={form.rent} onChange={handleChange} required min={0} />

        <label>Available From</label>
        <input type="date" name="availableFrom" value={form.availableFrom} onChange={handleChange} required />

        <label>Room Type</label>
        <select name="roomType" value={form.roomType} onChange={handleChange}>
          <option value="single">Single</option>
          <option value="shared">Shared</option>
          <option value="1bhk">1BHK</option>
          <option value="2bhk">2BHK</option>
          <option value="studio">Studio</option>
        </select>

        <label>Furnishing Status</label>
        <select name="furnishingStatus" value={form.furnishingStatus} onChange={handleChange}>
          <option value="unfurnished">Unfurnished</option>
          <option value="semi-furnished">Semi-furnished</option>
          <option value="furnished">Furnished</option>
        </select>

        <label>Description</label>
        <textarea name="description" value={form.description} onChange={handleChange} rows={4} />

        <label>Photos (up to 6)</label>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setPhotoFiles(Array.from(e.target.files).slice(0, 6))}
        />

        <button className="btn-primary" type="submit" disabled={submitting}>
          {submitting ? "Posting..." : "Post Listing"}
        </button>
      </form>
    </div>
  );
};

export default NewListing;
