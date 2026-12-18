import React, { useEffect, useState } from "react";
import { Edit2, Plus, Trash2, UserCheck, Users, X } from "lucide-react";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../context/AuthContext";

const EMPTY_FORM = {
  name: "",
  email: "",
  password: "",
  role: "evaluador",
  area: "",
  position: "",
  hierarchy_level: "",
  manager_id: "",
  is_active: true,
};

export default function UsersAdmin() {
  const { organization } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/users");
      setUsers(Array.isArray(res.data) ? res.data : res.data?.items || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Error al cargar el catálogo de usuarios.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (u) => {
    setEditingId(u.id);
    setForm({
      name: u.name || "",
      email: u.email || "",
      password: "",
      role: u.role || "evaluador",
      area: u.area || "",
      position: u.position || "",
      hierarchy_level: u.hierarchy_level || "",
      manager_id: u.manager_id ?? "",
      is_active: u.is_active !== false,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        area: form.area.trim() || null,
        position: form.position.trim() || null,
        hierarchy_level: form.hierarchy_level || "",
        manager_id: form.manager_id ? Number(form.manager_id) : null,
        is_active: Boolean(form.is_active),
      };
      if (form.password) {
        payload.password = form.password;
      }
      if (editingId) {
        await api.put(`/api/users/${editingId}`, payload);
      } else {
        await api.post("/api/users", payload);
      }
      setModalOpen(false);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo guardar el usuario.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (u) => {
    if (!window.confirm(`¿Eliminar o desactivar a ${u.name}?`)) return;
    try {
      await api.delete(`/api/users/${u.id}`);
      await loadUsers();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo eliminar el usuario.");
    }
  };

  const userById = Object.fromEntries(users.map((u) => [u.id, u]));
  const areasList = organization?.areas || [];

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Cuentas, Roles y Organigrama</h1>
            <p className="page-subtitle">
              Administra accesos, áreas, puestos y relación jefe-equipo para reportes 180°/360°.
            </p>
          </div>
          <div className="header-actions">
            <ThemeToggle />
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              <Plus size={16} />
              <span>Nuevo usuario</span>
            </button>
          </div>
        </div>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}

        <div className="glass-card">
          <div className="section-title">
            <Users size={18} color="var(--color-primary)" />
            <span>Directorio ({users.length})</span>
          </div>

          {loading ? (
            <div className="empty-state">Cargando usuarios…</div>
          ) : users.length === 0 ? (
            <div className="empty-state">No hay usuarios registrados.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Área</th>
                    <th>Puesto</th>
                    <th>Nivel</th>
                    <th>Jefe inmediato</th>
                    <th>Estado</th>
                    <th style={{ textAlign: "right" }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td style={{ fontWeight: 600 }}>{u.name}</td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`badge ${u.role === "admin" ? "badge-info" : "badge-neutral"}`}>
                          {u.role === "admin" ? "Admin" : "Evaluador"}
                        </span>
                      </td>
                      <td>{u.area || "—"}</td>
                      <td>{u.position || "—"}</td>
                      <td>{u.hierarchy_level || "—"}</td>
                      <td>{u.manager_id ? userById[u.manager_id]?.name || `#${u.manager_id}` : "—"}</td>
                      <td>
                        <span className={`badge ${u.is_active !== false ? "badge-success" : "badge-danger"}`}>
                          {u.is_active !== false ? "Activo" : "Inactivo"}
                        </span>
                      </td>
                      <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => openEdit(u)}
                          style={{ marginRight: 6 }}
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(u)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {modalOpen && (
          <div className="modal-overlay" onClick={() => setModalOpen(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                  {editingId ? "Editar usuario" : "Crear nuevo usuario"}
                </h3>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setModalOpen(false)}>
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="field-label">Nombre completo</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">Correo electrónico</label>
                    <input
                      type="email"
                      required
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="field-label">
                      Contraseña {editingId ? "(dejar vacío para mantener)" : ""}
                    </label>
                    <input
                      type="password"
                      required={!editingId}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">Rol de sistema</label>
                    <select
                      value={form.role}
                      onChange={(e) => setForm({ ...form, role: e.target.value })}
                    >
                      <option value="evaluador">Evaluador / Líder</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="field-label">Área / Departamento</label>
                    {areasList.length > 0 ? (
                      <select
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value })}
                      >
                        <option value="">Selecciona un área</option>
                        {areasList.map((a) => (
                          <option key={a} value={a}>{a}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={form.area}
                        onChange={(e) => setForm({ ...form, area: e.target.value })}
                        placeholder="Ej. Terapia, Administración"
                      />
                    )}
                  </div>
                  <div>
                    <label className="field-label">Puesto</label>
                    <input
                      type="text"
                      value={form.position}
                      onChange={(e) => setForm({ ...form, position: e.target.value })}
                      placeholder="Ej. Coordinador"
                    />
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, alignItems: "center" }}>
                  <div>
                    <label className="field-label">Nivel jerárquico (para pares 360°)</label>
                    <select
                      value={form.hierarchy_level}
                      onChange={(e) => setForm({ ...form, hierarchy_level: e.target.value })}
                    >
                      <option value="">Sin nivel especificado</option>
                      <option value="Dirección">Dirección</option>
                      <option value="Coordinación">Coordinación</option>
                      <option value="Especialista">Especialista</option>
                      <option value="Operativo">Operativo</option>
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Jefe inmediato</label>
                    <select
                      value={form.manager_id}
                      onChange={(e) => setForm({ ...form, manager_id: e.target.value })}
                    >
                      <option value="">Sin jefe asignado</option>
                      {users
                        .filter((u) => u.id !== editingId)
                        .map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name} ({u.position || u.area || u.role})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    />
                    Usuario activo
                  </label>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    <UserCheck size={15} />
                    <span>{saving ? "Guardando…" : "Guardar"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
