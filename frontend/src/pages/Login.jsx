import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Lock, Mail, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "../components/ThemeToggle";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate("/dashboard-clima", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Credenciales incorrectas. Verifica tu correo y contraseña.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-shell">
      <div style={{ position: "fixed", top: 18, right: 18 }}>
        <ThemeToggle />
      </div>

      <div className="glass-card login-card">
        <div style={{ textAlign: "center", marginBottom: 24 }}>
          <div
            className="sidebar-logo-mark"
            style={{ width: 54, height: 54, fontSize: 22, margin: "0 auto 12px" }}
          >
            EG
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)" }}>
            Estrella Guía I.A.P.
          </h1>
          <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
            Plataforma de Clima Laboral y Evaluación 180° / 360°
          </p>
        </div>

        {error && (
          <div className="alert-banner alert-banner--error" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label className="field-label" htmlFor="login-email">
              Correo electrónico
            </label>
            <div style={{ position: "relative" }}>
              <Mail
                size={16}
                style={{
                  position: "absolute",
                  left: 11,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-muted)",
                }}
              />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@estrellaguia.org.mx"
                style={{ paddingLeft: 34 }}
              />
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="login-password">
              Contraseña
            </label>
            <div style={{ position: "relative" }}>
              <Lock
                size={16}
                style={{
                  position: "absolute",
                  left: 11,
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "var(--text-muted)",
                }}
              />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{ paddingLeft: 34 }}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", padding: "11px 16px", marginTop: 6 }}
            disabled={submitting}
          >
            <Sparkles size={16} />
            <span>{submitting ? "Ingresando…" : "Iniciar sesión"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
