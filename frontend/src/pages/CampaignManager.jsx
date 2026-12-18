import React, { useEffect, useState } from "react";
import {
  Copy,
  Plus,
  Power,
  QrCode,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ThemeToggle from "../components/ThemeToggle";
import QrModal from "../components/QrModal";
import { formatDateEsMx } from "../utils/reportPeriod";
import { ROLE_LABELS } from "../utils/classification";

export default function CampaignManager() {
  const [campaigns, setCampaigns] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({
    title: "",
    template_id: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: "",
    is_active: true,
    target_user_ids: [],
  });
  const [saving, setSaving] = useState(false);

  const [qrState, setQrState] = useState({ isOpen: false, url: "", title: "", subtitle: "" });
  const [assignModal, setAssignModal] = useState({
    open: false,
    loading: false,
    saving: false,
    campaign: null,
    target: null,
    allowedRoles: [],
    assignments: [],
    suggestions: [],
    newUserId: "",
    newRole: "par",
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [campRes, tplRes, usrRes] = await Promise.all([
        api.get("/api/campaigns"),
        api.get("/api/templates"),
        api.get("/api/users").catch(() => ({ data: [] })),
      ]);
      setCampaigns(Array.isArray(campRes.data) ? campRes.data : campRes.data?.items || []);
      setTemplates(Array.isArray(tplRes.data) ? tplRes.data : tplRes.data?.items || []);
      setUsers(Array.isArray(usrRes.data) ? usrRes.data : usrRes.data?.items || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Error al cargar campañas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const selectedTemplate = templates.find((t) => String(t.id) === String(form.template_id));
  const isEvalTemplate =
    selectedTemplate?.category === "EVAL_180" || selectedTemplate?.category === "EVAL_360";

  const toggleTargetUser = (userId) => {
    setForm((prev) => {
      const exists = prev.target_user_ids.includes(userId);
      return {
        ...prev,
        target_user_ids: exists
          ? prev.target_user_ids.filter((id) => id !== userId)
          : [...prev.target_user_ids, userId],
      };
    });
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const res = await api.post("/api/campaigns", {
        title: form.title.trim(),
        template_id: Number(form.template_id),
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        is_active: form.is_active,
      });
      const createdId = res.data?.id;
      if (createdId && isEvalTemplate && form.target_user_ids.length > 0) {
        await api.post(`/api/campaigns/${createdId}/targets`, {
          user_ids: form.target_user_ids,
        });
      }
      setCreateOpen(false);
      setForm({
        title: "",
        template_id: "",
        start_date: new Date().toISOString().slice(0, 10),
        end_date: "",
        is_active: true,
        target_user_ids: [],
      });
      setMessage("Campaña creada exitosamente.");
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo crear la campaña.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (camp) => {
    try {
      await api.patch(`/api/campaigns/${camp.id}`, { is_active: !camp.is_active });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo actualizar el estado.");
    }
  };

  const handleUpdateEndDate = async (camp, newDate) => {
    try {
      await api.patch(`/api/campaigns/${camp.id}`, { end_date: newDate || null });
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo actualizar la fecha de cierre.");
    }
  };

  const handleDelete = async (camp) => {
    if (!window.confirm(`¿Eliminar la campaña "${camp.title}"?`)) return;
    try {
      await api.delete(`/api/campaigns/${camp.id}`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo eliminar la campaña.");
    }
  };

  const handleImportResponses = async (campId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      const res = await api.post(`/api/campaigns/${campId}/import-responses`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage(`Respuestas históricas importadas (${res.data?.imported ?? "OK"}).`);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "Error al importar respuestas históricas.");
    } finally {
      e.target.value = "";
    }
  };

  const refreshAssignments = async (camp, target) => {
    const res = await api.get(`/api/campaigns/${camp.id}/targets/${target.id}/assignments`);
    setAssignModal((m) => ({
      ...m,
      loading: false,
      target: res.data.target || target,
      allowedRoles: res.data.allowed_roles || [],
      assignments: res.data.assignments || [],
      suggestions: res.data.suggestions || [],
      newRole: (res.data.allowed_roles || ["par"])[0] || "par",
    }));
  };

  const openAssignmentsModal = async (camp, target) => {
    setAssignModal({
      open: true,
      loading: true,
      saving: false,
      campaign: camp,
      target,
      allowedRoles: [],
      assignments: [],
      suggestions: [],
      newUserId: "",
      newRole: "par",
    });
    try {
      await refreshAssignments(camp, target);
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudieron cargar las asignaciones.");
      setAssignModal((m) => ({ ...m, open: false, loading: false }));
    }
  };

  const handleApplySuggestions = async () => {
    const { campaign, target, suggestions } = assignModal;
    if (!campaign || !target || !suggestions.length) return;
    setAssignModal((m) => ({ ...m, saving: true }));
    try {
      await api.post(`/api/campaigns/${campaign.id}/targets/${target.id}/assignments`, {
        assignments: suggestions.map((s) => ({
          evaluator_user_id: s.evaluator_user_id,
          evaluator_role: s.evaluator_role,
        })),
      });
      await refreshAssignments(campaign, target);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudieron aplicar las sugerencias.");
    } finally {
      setAssignModal((m) => ({ ...m, saving: false }));
    }
  };

  const handleAddSingleAssignment = async (e) => {
    e.preventDefault();
    const { campaign, target, newUserId, newRole } = assignModal;
    if (!campaign || !target || !newUserId) return;
    setAssignModal((m) => ({ ...m, saving: true }));
    try {
      await api.post(`/api/campaigns/${campaign.id}/targets/${target.id}/assignments`, {
        assignments: [{ evaluator_user_id: Number(newUserId), evaluator_role: newRole }],
      });
      setAssignModal((m) => ({ ...m, newUserId: "" }));
      await refreshAssignments(campaign, target);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo agregar el evaluador.");
    } finally {
      setAssignModal((m) => ({ ...m, saving: false }));
    }
  };

  const handleDeleteAssignment = async (assignmentId) => {
    const { campaign, target } = assignModal;
    if (!campaign || !target) return;
    try {
      await api.delete(`/api/campaigns/${campaign.id}/targets/${target.id}/assignments/${assignmentId}`);
      await refreshAssignments(campaign, target);
      await loadAll();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo eliminar la asignación.");
    }
  };

  const buildSurveyUrl = (linkHash) => `${window.location.origin}/survey/${linkHash}`;

  const copyLink = async (linkHash) => {
    try {
      await navigator.clipboard.writeText(buildSurveyUrl(linkHash));
      setMessage("Liga copiada al portapapeles.");
    } catch {
      // ignore
    }
  };

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Campañas, Ligas Públicas y QR</h1>
            <p className="page-subtitle">
              Administra vigencias, ligas generales de Clima, ligas individuales 180°/360° e importación histórica.
            </p>
          </div>
          <div className="header-actions">
            <ThemeToggle />
            <button type="button" className="btn btn-primary" onClick={() => setCreateOpen(true)}>
              <Plus size={16} />
              <span>Nueva campaña</span>
            </button>
          </div>
        </div>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}
        {message && <div className="alert-banner alert-banner--success">{message}</div>}

        {loading ? (
          <div className="glass-card empty-state">Cargando campañas…</div>
        ) : campaigns.length === 0 ? (
          <div className="glass-card empty-state">Aún no hay campañas creadas.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {campaigns.map((camp) => {
              const targets = camp.targets || [];
              const is360 = camp.category === "EVAL_180" || camp.category === "EVAL_360";
              return (
                <div key={camp.id} className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <h3 style={{ fontSize: 17, fontWeight: 700 }}>{camp.title}</h3>
                        <span className="badge badge-info">{camp.category || "ENCUESTA"}</span>
                        <span className={`badge ${camp.is_active ? "badge-success" : "badge-neutral"}`}>
                          {camp.is_active ? "Activa" : "Cerrada"}
                        </span>
                      </div>
                      <p style={{ fontSize: 12, color: "var(--text-secondary)", marginTop: 4 }}>
                        Inicio: {formatDateEsMx(camp.start_date || camp.created_at)} · Respuestas totales:{" "}
                        <strong>{camp.response_count ?? camp.total_responses ?? 0}</strong>
                      </p>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 11, color: "var(--text-secondary)" }}>Cierre:</span>
                        <input
                          type="date"
                          value={camp.end_date ? String(camp.end_date).slice(0, 10) : ""}
                          onChange={(e) => handleUpdateEndDate(camp, e.target.value)}
                          style={{ width: 145, padding: "5px 8px", fontSize: 12 }}
                        />
                      </div>

                      {!is360 && camp.link_hash && (
                        <>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => copyLink(camp.link_hash)}
                          >
                            <Copy size={13} /> Copiar liga
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() =>
                              setQrState({
                                isOpen: true,
                                url: buildSurveyUrl(camp.link_hash),
                                title: camp.title,
                                subtitle: "Liga pública de Clima Laboral",
                              })
                            }
                          >
                            <QrCode size={13} /> QR
                          </button>
                        </>
                      )}

                      <label className="btn btn-secondary btn-sm" style={{ cursor: "pointer" }}>
                        <Upload size={13} /> Importar CSV/XLSX
                        <input
                          type="file"
                          accept=".xlsx,.xls,.csv"
                          hidden
                          onChange={(e) => handleImportResponses(camp.id, e)}
                        />
                      </label>

                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => handleToggleActive(camp)}
                        title={camp.is_active ? "Cerrar campaña" : "Reactivar campaña"}
                      >
                        <Power size={13} /> {camp.is_active ? "Cerrar" : "Activar"}
                      </button>

                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(camp)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Per-target table for 180/360 */}
                  {is360 && (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Evaluado</th>
                            <th>Área / Puesto</th>
                            <th style={{ textAlign: "center" }}>Respuestas</th>
                            <th style={{ textAlign: "right" }}>Liga / QR Individual</th>
                          </tr>
                        </thead>
                        <tbody>
                          {targets.length === 0 ? (
                            <tr>
                              <td colSpan={4} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                                Sin evaluados asignados en esta campaña.
                              </td>
                            </tr>
                          ) : (
                            targets.map((t) => (
                              <tr key={t.id}>
                                <td style={{ fontWeight: 600 }}>{t.evaluated_name || t.user_name || t.name || `Usuario #${t.evaluated_user_id || t.user_id}`}</td>
                                <td>{[t.evaluated_area || t.area, t.position].filter(Boolean).join(" · ") || "—"}</td>
                                <td style={{ textAlign: "center" }}>
                                  <span className="badge badge-neutral">
                                    {t.response_count ?? t.total_responses ?? 0}
                                  </span>
                                  {t.assignments_count > 0 && (
                                    <span className="badge badge-info" style={{ marginLeft: 6 }}>
                                      {t.assignments_completed ?? 0}/{t.assignments_count} asignados
                                    </span>
                                  )}
                                </td>
                                <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ marginRight: 6 }}
                                    onClick={() => openAssignmentsModal(camp, t)}
                                  >
                                    <Users size={13} /> Evaluadores
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-secondary btn-sm"
                                    style={{ marginRight: 6 }}
                                    onClick={() => copyLink(t.link_hash)}
                                  >
                                    <Copy size={13} /> Liga
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-primary btn-sm"
                                    onClick={() =>
                                      setQrState({
                                        isOpen: true,
                                        url: buildSurveyUrl(t.link_hash),
                                        title: `${t.evaluated_name || t.user_name || t.name}`,
                                        subtitle: camp.title,
                                      })
                                    }
                                  >
                                    <QrCode size={13} /> QR
                                  </button>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Create Campaign Modal */}
        {createOpen && (
          <div className="modal-overlay" onClick={() => setCreateOpen(false)}>
            <div className="modal-box" onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <h3 style={{ fontSize: 17, fontWeight: 700 }}>Crear nueva campaña</h3>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCreateOpen(false)}>
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label className="field-label">Título de la campaña</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Ej. Clima Laboral 2026-Q2"
                  />
                </div>

                <div>
                  <label className="field-label">Plantilla base</label>
                  <select
                    required
                    value={form.template_id}
                    onChange={(e) => setForm({ ...form, template_id: e.target.value, target_user_ids: [] })}
                  >
                    <option value="">Selecciona una plantilla…</option>
                    {templates.map((tpl) => (
                      <option key={tpl.id} value={tpl.id}>
                        {tpl.name} ({tpl.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="field-label">Fecha de inicio</label>
                    <input
                      type="date"
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="field-label">Fecha de cierre (inclusiva)</label>
                    <input
                      type="date"
                      value={form.end_date}
                      onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                    />
                  </div>
                </div>

                {isEvalTemplate && (
                  <div>
                    <label className="field-label">
                      <Users size={13} style={{ display: "inline", marginRight: 4 }} />
                      Selecciona personas a evaluar ({form.target_user_ids.length} seleccionadas)
                    </label>
                    <div
                      style={{
                        maxHeight: 190,
                        overflowY: "auto",
                        border: "1px solid var(--border-color)",
                        borderRadius: 8,
                        padding: 8,
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      {users.map((u) => (
                        <label key={u.id} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                          <input
                            type="checkbox"
                            checked={form.target_user_ids.includes(u.id)}
                            onChange={() => toggleTargetUser(u.id)}
                          />
                          <span>
                            {u.name} <small style={{ color: "var(--text-muted)" }}>({u.area || u.position || u.email})</small>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                  <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? "Creando…" : "Crear campaña"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Assignments Modal (Option A) */}
        {assignModal.open && (
          <div className="modal-overlay" onClick={() => setAssignModal((m) => ({ ...m, open: false }))}>
            <div className="modal-box" style={{ maxWidth: 740 }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header">
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 700 }}>
                    Evaluadores asignados — {assignModal.target?.evaluated_name}
                  </h3>
                  <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                    {assignModal.campaign?.title} · Enlaces individuales de un solo uso con rol fijo
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setAssignModal((m) => ({ ...m, open: false }))}
                >
                  <X size={16} />
                </button>
              </div>

              {assignModal.loading ? (
                <div className="empty-state">Cargando asignaciones y sugerencias…</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                  {assignModal.suggestions.length > 0 && (
                    <div
                      style={{
                        padding: 12,
                        borderRadius: 10,
                        background: "color-mix(in srgb, var(--color-primary) 8%, transparent)",
                        border: "1px solid color-mix(in srgb, var(--color-primary) 24%, transparent)",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div style={{ fontSize: 13 }}>
                        <strong>{assignModal.suggestions.length} sugerencias</strong> detectadas por organigrama y nivel jerárquico (auto, jefe, pares, colaboradores).
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={assignModal.saving}
                        onClick={handleApplySuggestions}
                      >
                        <Plus size={13} /> Aplicar sugerencias
                      </button>
                    </div>
                  )}

                  <form onSubmit={handleAddSingleAssignment} style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8, alignItems: "end" }}>
                    <div>
                      <label className="field-label">Agregar evaluador</label>
                      <select
                        value={assignModal.newUserId}
                        onChange={(e) => setAssignModal((m) => ({ ...m, newUserId: e.target.value }))}
                        required
                      >
                        <option value="">Selecciona usuario…</option>
                        {users
                          .filter((u) => u.is_active !== false)
                          .map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name} ({u.hierarchy_level || u.position || u.area || u.role})
                            </option>
                          ))}
                      </select>
                    </div>
                    <div>
                      <label className="field-label">Rol</label>
                      <select
                        value={assignModal.newRole}
                        onChange={(e) => setAssignModal((m) => ({ ...m, newRole: e.target.value }))}
                      >
                        {assignModal.allowedRoles.map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r] || r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button type="submit" className="btn btn-primary btn-sm" disabled={assignModal.saving}>
                      <Plus size={13} /> Asignar
                    </button>
                  </form>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Evaluador</th>
                          <th>Rol fijo</th>
                          <th>Estado</th>
                          <th style={{ textAlign: "right" }}>Enlace individual</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignModal.assignments.length === 0 ? (
                          <tr>
                            <td colSpan={4} style={{ textAlign: "center", color: "var(--text-muted)" }}>
                              Aún no hay evaluadores asignados. Aplica las sugerencias o agrega uno manualmente.
                            </td>
                          </tr>
                        ) : (
                          assignModal.assignments.map((a) => (
                            <tr key={a.id}>
                              <td>
                                <div style={{ fontWeight: 600 }}>{a.evaluator_name}</div>
                                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>
                                  {[a.evaluator_hierarchy_level, a.evaluator_area].filter(Boolean).join(" · ")}
                                </div>
                              </td>
                              <td>
                                <span className="badge badge-info">
                                  {ROLE_LABELS[a.evaluator_role] || a.evaluator_role}
                                </span>
                              </td>
                              <td>
                                <span className={`badge ${a.used_at ? "badge-success" : "badge-warning"}`}>
                                  {a.used_at ? "Respondida" : "Pendiente"}
                                </span>
                              </td>
                              <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  style={{ marginRight: 6 }}
                                  onClick={() => copyLink(a.link_hash)}
                                >
                                  <Copy size={13} /> Liga
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  style={{ marginRight: 6 }}
                                  onClick={() =>
                                    setQrState({
                                      isOpen: true,
                                      url: buildSurveyUrl(a.link_hash),
                                      title: `${a.evaluator_name} (${ROLE_LABELS[a.evaluator_role] || a.evaluator_role})`,
                                      subtitle: `Evaluado: ${assignModal.target?.evaluated_name}`,
                                    })
                                  }
                                >
                                  <QrCode size={13} />
                                </button>
                                {!a.used_at && (
                                  <button
                                    type="button"
                                    className="btn btn-danger btn-sm"
                                    onClick={() => handleDeleteAssignment(a.id)}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <QrModal
          isOpen={qrState.isOpen}
          onClose={() => setQrState((s) => ({ ...s, isOpen: false }))}
          url={qrState.url}
          title={qrState.title}
          subtitle={qrState.subtitle}
        />
      </main>
    </div>
  );
}
