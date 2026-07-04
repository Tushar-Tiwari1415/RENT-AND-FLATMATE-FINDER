import { useEffect, useState } from "react";
import api from "../api/axios";

const TenantProfile = () => {
  const [form, setForm] = useState({
    preferredLocation: "",
    budgetMin: "",
    budgetMax: "",
    moveInDate: "",
    preferredRoomType: "any",
    lifestyleNotes: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    api
      .get("/profile/me")
      .then((res) => {
        if (res.data.profile) {
          const p = res.data.profile;
          setForm({
            preferredLocation: p.preferredLocation,
            budgetMin: p.budgetMin,
            budgetMax: p.budgetMax,
            moveInDate: p.moveInDate?.slice(0, 10) || "",
            preferredRoomType: p.preferredRoomType,
            lifestyleNotes: p.lifestyleNotes || "",
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);
    try {
      await api.post("/profile", {
        ...form,
        budgetMin: Number(form.budgetMin),
        budgetMax: Number(form.budgetMax),
      });
      setSuccess("Profile saved! You'll now see compatibility scores on listings.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="page-loading">Loading...</div>;

  return (
    <div className="page-container narrow">
      <h1>My Tenant Profile</h1>
      <p className="subtitle">
        This helps our AI compatibility engine rank listings that best match your budget and location preferences.
      </p>
      <form className="form-card" onSubmit={handleSubmit}>
        {error && <div className="alert-error">{error}</div>}
        {success && <div className="alert-success">{success}</div>}

        <label>Preferred Location</label>
        <input
          type="text"
          name="preferredLocation"
          value={form.preferredLocation}
          onChange={handleChange}
          required
        />

        <label>Budget Range (per month)</label>
        <div className="input-row">
          <input type="number" name="budgetMin" placeholder="Min" value={form.budgetMin} onChange={handleChange} required min={0} />
          <input type="number" name="budgetMax" placeholder="Max" value={form.budgetMax} onChange={handleChange} required min={0} />
        </div>

        <label>Move-in Date</label>
        <input type="date" name="moveInDate" value={form.moveInDate} onChange={handleChange} required />

        <label>Preferred Room Type</label>
        <select name="preferredRoomType" value={form.preferredRoomType} onChange={handleChange}>
          <option value="any">Any</option>
          <option value="single">Single</option>
          <option value="shared">Shared</option>
          <option value="1bhk">1BHK</option>
          <option value="2bhk">2BHK</option>
          <option value="studio">Studio</option>
        </select>

        <label>Lifestyle Notes (optional)</label>
        <textarea
          name="lifestyleNotes"
          value={form.lifestyleNotes}
          onChange={handleChange}
          rows={3}
          placeholder="e.g. non-smoker, works night shifts, has a cat"
        />

        <button className="btn-primary" type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
};

export default TenantProfile;
