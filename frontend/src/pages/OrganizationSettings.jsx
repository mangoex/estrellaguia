import React, { useEffect, useState } from "react";
import { Building2, Plus, Save, Trash2 } from "lucide-react";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";

export default function OrganizationSettings() {
  const { refreshOrganization } = useAuth();
  const [form, setForm] = useState({
    name: "Estrella Guía I.A.P.",
    logo_url: "",
    primary_color: "#008B6B",
    accent_color: "#C7E678",
    areas: [],
  });
  const [newArea, setNewArea] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadOrg = async () => {
      try {
        const res = await api.get("/api/organization");
        setForm({
          name: res.data.name || "Estrella Guía I.A.P.",
          logo_url: res.data.logo_url || "",
          primary_color: res.data.primary_color || "#008B6B",
          accent_color: res.data.accent_color || "#C7E678",
          areas: Array.isArray(res.data.areas) ? res.data.areas : [],
        });
      } catch (err) {
        setError(err.response?.data?.detail || "Error al cargar configuración institucional.");
      } finally {
        setLoading(false);
      }
    };
    loadOrg();
  }, []);

  const handleAddArea = () => {
    const trimmed = newArea.trim();
    if (!trimmed || form.areas.includes(trimmed)) return;
    setForm((prev) => ({ ...prev, areas: [...prev.areas, trimmed] }));
    setNewArea("");
  };

  const handleRemoveArea = (areaToRemove) => {
    setForm((prev) => ({
      ...prev,
      areas: prev.areas.filter((a) => a !== areaToRemove),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await api.put("/api/organization", form);
      await refreshOrganization();
      setMessage("Configuración institucional guardada correctamente.");
    } catch (err) {
      setError(err.response?.data?.detail || "Error al guardar la configuración.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Configuración Institucional</h1>
            <p className="page-subtitle">
              Identidad visual, logotipo, colores de marca y catálogo de áreas de Estrella Guía I.A.P.
            </p>
          </div>
          <div className="header-actions">
            <ThemeToggle />
          </div>
        </div>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}
        {message && <div className="alert-banner alert-banner--success">{message}</div>}

        {loading ? (
          <div className="glass-card empty-state">Cargando configuración…</div>
        ) : (
          <form onSubmit={handleSave} className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 760 }}>
            <div className="section-title" style={{ marginBottom: 0 }}>
              <Building2 size={18} color="var(--color-primary)" />
              <span>Identidad de la Organización</span>
            </div>

            <div>
              <label className="field-label">Nombre de la organización</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div>
              <label className="field-label">URL del logotipo (opcional)</label>
              <input
                type="url"
                value={form.logo_url}
                onChange={(e) => setForm({ ...form, logo_url: e.target.value })}
                placeholder="https://..."
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <div>
                <label className="field-label">Color primario</label>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <input
                    type="color"
                    value={form.primary_color}
                    onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                    style={{ width: 48, height: 38, padding: 2 }}
                  />
                  <input
                    type="text"
                    value={form.primary_color}
                    onChange={(e) => setForm({ ...form, primary_color: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="field-label">Color acento</label>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <input
                    type="color"
                    value={form.accent_color}
                    onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
                    style={{ width: 48, height: 38, padding: 2 }}
                  />
                  <input
                    type="text"
                    value={form.accent_color}
                    onChange={(e) => setForm({ ...form, accent_color: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="field-label">Catálogo de Áreas ({form.areas.length})</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input
                  type="text"
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddArea();
                    }
                  }}
                  placeholder="Agregar nueva área (ej. Dirección, Terapia, Administración)"
                />
                <button type="button" className="btn btn-secondary" onClick={handleAddArea}>
                  <Plus size={15} />
                  <span>Agregar</span>
                </button>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {form.areas.map((area) => (
                  <span
                    key={area}
                    className="badge badge-neutral"
                    style={{ padding: "5px 10px", fontSize: 12, gap: 6 }}
                  >
                    {area}
                    <button
                      type="button"
                      onClick={() => handleRemoveArea(area)}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        color: "var(--color-danger)",
                        display: "inline-flex",
                      }}
                      aria-label={`Eliminar ${area}`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                <span>{saving ? "Guardando…" : "Guardar cambios"}</span>
              </button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
