import { useState } from "react";
import { Navigate, useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "../auth";
import { useSlow } from "../useSlow";
import Icon from "../components/Icon";
import { ErrorMessage } from "../components/States";

export default function Login() {
  const { user, login, expired } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const loginRequest = useMutation({ mutationFn: (credentials) => login(credentials.email, credentials.password) });
  const slow = useSlow(loginRequest.isPending);

  // Already logged in (or just logged in): go to the page you came from.
  if (user) return <Navigate to={location.state?.from || "/"} replace />;

  function submit(e) {
    e.preventDefault();
    loginRequest.mutate({ email, password });
  }

  return (
    <div className="login-page">
      <form className="login-card card" onSubmit={submit}>
        <div className="brand login-brand">
          <span className="brand-mark">
            <Icon name="box" size={18} />
          </span>
          Inventory
        </div>
        <h1>Log in</h1>
        <p className="muted">Manage products, stock and suppliers.</p>

        {expired && !loginRequest.error && (
          <div className="alert alert-info">Your session expired. Please log in again.</div>
        )}
        <ErrorMessage error={loginRequest.error} />

        <label className="field">
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus autoComplete="email" />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>
        <button type="submit" className="btn btn-primary btn-block" disabled={loginRequest.isPending}>
          {loginRequest.isPending ? "Logging in…" : "Log in"}
        </button>
        {slow && (
          <p className="muted small center">Waking up the server… on the free plan this can take up to a minute.</p>
        )}
      </form>
    </div>
  );
}
