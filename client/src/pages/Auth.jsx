import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Notice from "../components/Notice";

export default function Auth({ mode = "login" }) {
  const isRegister = mode === "register";
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { acceptAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function change(event) {
    setForm((previous) => ({ ...previous, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(isRegister ? "/auth/register" : "/auth/login", form);
      acceptAuth(data);
      const requestedPath = location.state?.from;
      const destination = data.user.role === "admin"
        ? "/admin"
        : data.user.role === "organizer"
          ? "/organizer"
          : requestedPath?.startsWith("/book/") || requestedPath === "/my-bookings"
            ? requestedPath
            : "/temples";
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="container auth-wrap">
    <div className="auth-card mx-auto">
      <h2>{isRegister ? "Create your devotee account" : "Welcome back"}</h2>
      <p className="text-secondary">{isRegister ? "Register to explore temples and book darshan." : "Sign in to continue to DarshanEase."}</p>
      <Notice error={error} />
      <form onSubmit={submit}>
        {isRegister && <>
          <label className="form-label" htmlFor="auth-name">Full name</label>
          <input id="auth-name" className="form-control mb-3" name="name" value={form.name} onChange={change} required maxLength="100" />
          <label className="form-label" htmlFor="auth-phone">Phone</label>
          <input id="auth-phone" className="form-control mb-3" name="phone" type="tel" value={form.phone} onChange={change} />
        </>}
        <label className="form-label" htmlFor="auth-email">Email</label>
        <input id="auth-email" className="form-control mb-3" type="email" name="email" autoComplete="username" value={form.email} onChange={change} required />
        <label className="form-label" htmlFor="auth-password">Password</label>
        <div className="password-input-wrap mb-3">
          <input id="auth-password" className="form-control" type={showPassword ? "text" : "password"} name="password" autoComplete={isRegister ? "new-password" : "current-password"} value={form.password} onChange={change} required minLength="8" />
          <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
            {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        <button className="btn btn-gold w-100" disabled={busy}>{busy ? "Please wait…" : isRegister ? "Create account" : "Login"}</button>
      </form>
      <div className="mt-3 small">{isRegister ? <>Already registered? <Link to="/login">Login</Link></> : <>New devotee? <Link to="/register">Create account</Link></>}</div>
    </div>
  </main>;
}
