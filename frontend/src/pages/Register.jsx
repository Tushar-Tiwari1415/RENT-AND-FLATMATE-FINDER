import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "tenant", phone: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await register(form);
      if (user.role === "owner") navigate("/owner/dashboard");
      else navigate("/tenant/profile");
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-form" onSubmit={handleSubmit}>
        <h2>Create an Account</h2>
        {error && <div className="alert-error">{error}</div>}

        <label>I am a</label>
        <div className="role-toggle">
          <button
            type="button"
            className={form.role === "tenant" ? "role-btn active" : "role-btn"}
            onClick={() => setForm({ ...form, role: "tenant" })}
          >
            Tenant (looking for a room)
          </button>
          <button
            type="button"
            className={form.role === "owner" ? "role-btn active" : "role-btn"}
            onClick={() => setForm({ ...form, role: "owner" })}
          >
            Owner (renting out a room)
          </button>
        </div>

        <label>Full Name</label>
        <input type="text" name="name" value={form.name} onChange={handleChange} required />
        <label>Email</label>
        <input type="email" name="email" value={form.email} onChange={handleChange} required />
        <label>Phone (optional)</label>
        <input type="tel" name="phone" value={form.phone} onChange={handleChange} />
        <label>Password</label>
        <input
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          minLength={6}
          required
        />
        <button className="btn-primary" type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Sign Up"}
        </button>
        <p className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
};

export default Register;
