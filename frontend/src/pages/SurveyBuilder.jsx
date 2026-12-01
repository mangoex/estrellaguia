import React, { useEffect, useState } from "react";
import {
  ClipboardList,
  Edit2,
  Plus,
  Save,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ThemeToggle from "../components/ThemeToggle";

const CATEGORIES = [
  { value: "CLIMA_LABORAL", label: "Clima Laboral" },
  { value: "EVAL_180", label: "Evaluación 180°" },
  { value: "EVAL_360", label: "Evaluación 360°" },
  { value: "PERSONALIZADA", label: "Personalizada" },
];

const DEFAULT_REPORT_CONFIG = {
  show_radar: true,
  show_heatmap: true,
  show_gap_analysis: true,
  show_open_answers: true,
  alert_threshold: 80,
};

const EMPTY_TEMPLATE = {
  name: "",
  category: "CLIMA_LABORAL",
  description: "",
  intent_prompt: "",
  scale_config: {
    min: 1,
    max: 5,
    labels: ["Nunca", "Casi nunca", "A veces", "Casi siempre", "Siempre"],
  },
  report_config: { ...DEFAULT_REPORT_CONFIG },
  dimensions: [],
  questions: [],
};

export default function SurveyBuilder() {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editing, setEditing] = useState(null); // null or template object
  const [selectedDimensions, setSelectedDimensions] = useState({});
  const [interpreting, setInterpreting] = useState(false);
  const [promptNotes, setPromptNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const loadTemplates = async () => {
    setLoading(true);
    try {
      const res = await api.get("/api/templates");
      setTemplates(Array.isArray(res.data) ? res.data : res.data?.items || []);
    } catch (err) {
      setError(err.response?.data?.detail || "Error al cargar plantillas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const startCreate = () => {
    setPromptNotes("");
    setSelectedDimensions({});
    setEditing({ ...EMPTY_TEMPLATE, report_config: { ...DEFAULT_REPORT_CONFIG }, questions: [], dimensions: [] });
  };

  const startEdit = (tpl) => {
    setPromptNotes("");
    const dims = Array.isArray(tpl.dimensions) ? tpl.dimensions : [];
    const dimMap = {};
    dims.forEach((d) => {
      const name = typeof d === "string" ? d : d.name || d.key;
      if (name) dimMap[name] = true;
    });
    setSelectedDimensions(dimMap);
    setEditing({
      id: tpl.id,
      name: tpl.name || "",
      category: tpl.category || "CLIMA_LABORAL",
      description: tpl.description || "",
      intent_prompt: tpl.intent_prompt || "",
      scale_config: tpl.scale_config || EMPTY_TEMPLATE.scale_config,
      report_config: { ...DEFAULT_REPORT_CONFIG, ...(tpl.report_config || {}) },
      dimensions: dims,
      questions: Array.isArray(tpl.questions) ? tpl.questions : [],
    });
  };

  const handleInterpretPrompt = async () => {
    if (!editing?.intent_prompt?.trim()) return;
    setInterpreting(true);
    setError("");
    setPromptNotes("");
    try {
      const res = await api.post("/api/ai/interpret-prompt", {
        category: editing.category,
        intent_prompt: editing.intent_prompt,
      });
      const data = res.data;
      const suggested = data.suggested_dimensions || [];
      const dimMap = { ...selectedDimensions };
      suggested.forEach((d) => {
        const key = typeof d === "string" ? d : d.name || d.key;
        if (key) dimMap[key] = true;
      });
      setSelectedDimensions(dimMap);
      setEditing((prev) => ({
        ...prev,
        scale_config: data.scale_config || prev.scale_config,
        report_config: { ...prev.report_config, ...(data.report_config || {}) },
        dimensions: suggested.length > 0 ? suggested : prev.dimensions,
      }));
      setPromptNotes(
        `${data.mode === "gemini" ? "[Gemini IA]" : "[Motor determinista]"} ${data.notes || "Configuración sugerida aplicada."}`
      );
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo interpretar el prompt.");
    } finally {
      setInterpreting(false);
    }
  };

  const handleAddQuestion = () => {
    setEditing((prev) => ({
      ...prev,
      questions: [
        ...(prev.questions || []),
        {
          dimension: prev.dimensions?.[0]
            ? typeof prev.dimensions[0] === "string"
              ? prev.dimensions[0]
              : prev.dimensions[0].name
            : "General",
          question_type: "likert",
          text_first_person: "",
          text_third_person: "",
          required: true,
        },
      ],
    }));
  };

  const updateQuestion = (index, field, value) => {
    setEditing((prev) => {
      const next = [...prev.questions];
      next[index] = { ...next[index], [field]: value };
      return { ...prev, questions: next };
    });
  };

  const removeQuestion = (index) => {
    setEditing((prev) => ({
      ...prev,
      questions: prev.questions.filter((_, i) => i !== index),
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const isEval = editing.category === "EVAL_180" || editing.category === "EVAL_360";
      const activeDims = Object.entries(selectedDimensions)
        .filter(([, checked]) => checked)
        .map(([k]) => k);

      const filteredQuestions =
        isEval && activeDims.length > 0
          ? editing.questions.filter((q) => !q.dimension || activeDims.includes(q.dimension))
          : editing.questions;

      const payload = {
        name: editing.name.trim(),
        category: editing.category,
        description: editing.description,
        intent_prompt: editing.intent_prompt,
        scale_config: editing.scale_config,
        report_config: editing.report_config,
        dimensions: activeDims.length > 0 ? activeDims : editing.dimensions,
        questions: filteredQuestions,
      };

      if (editing.id) {
        await api.put(`/api/templates/${editing.id}`, payload);
      } else {
        await api.post("/api/templates", payload);
      }
      setEditing(null);
      setMessage("Plantilla guardada correctamente.");
      await loadTemplates();
    } catch (err) {
      setError(err.response?.data?.detail || "Error al guardar la plantilla.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tpl) => {
    if (!window.confirm(`¿Eliminar la plantilla "${tpl.name}"?`)) return;
    try {
      await api.delete(`/api/templates/${tpl.id}`);
      await loadTemplates();
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo eliminar la plantilla.");
    }
  };

  const handleImportExcel = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setMessage("");
    const formData = new FormData();
    formData.append("file", file);
    try {
      await api.post("/api/templates/import-excel", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setMessage("Plantilla importada desde Excel exitosamente.");
      await loadTemplates();
    } catch (err) {
      setError(err.response?.data?.detail || "Error al importar plantilla desde Excel.");
    } finally {
      e.target.value = "";
    }
  };

  const allDimensionNames = editing
    ? Array.from(
        new Set([
          ...(editing.dimensions || []).map((d) => (typeof d === "string" ? d : d.name || d.key)),
          ...(editing.questions || []).map((q) => q.dimension).filter(Boolean),
        ])
      )
    : [];

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Constructor de Plantillas y Encuestas</h1>
            <p className="page-subtitle">
              Gestiona cuestionarios de Clima Laboral, 180°/360° (1ra/3ra persona) y asistente de prompt.
            </p>
          </div>
          <div className="header-actions">
            <ThemeToggle />
            <label className="btn btn-secondary" style={{ cursor: "pointer" }}>
              <Upload size={15} />
              <span>Importar Excel</span>
              <input type="file" accept=".xlsx,.xls,.csv" hidden onChange={handleImportExcel} />
            </label>
            <button type="button" className="btn btn-primary" onClick={startCreate}>
              <Plus size={16} />
              <span>Nueva plantilla</span>
            </button>
          </div>
        </div>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}
        {message && <div className="alert-banner alert-banner--success">{message}</div>}

        {editing ? (
          <form onSubmit={handleSave} className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: 18, fontWeight: 700 }}>
                {editing.id ? `Editando: ${editing.name}` : "Nueva Plantilla de Encuesta"}
              </h2>
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(null)}>
                <X size={15} /> Cerrar editor
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 14 }}>
              <div>
                <label className="field-label">Nombre de la plantilla</label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="Ej. Clima Laboral 2026 — Estrella Guía"
                />
              </div>
              <div>
                <label className="field-label">Categoría</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="field-label">Descripción</label>
              <input
                type="text"
                value={editing.description}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                placeholder="Propósito y alcance de la evaluación"
              />
            </div>

            {/* Intent Prompt Assistant */}
            <div
              style={{
                padding: 14,
                borderRadius: 10,
                background: "var(--bg-secondary)",
                border: "1px solid var(--border-color)",
                display: "flex",
                flexDirection: "column",
                gap: 10,
              }}
            >
              <label className="field-label" style={{ marginBottom: 0 }}>
                Asistente de Configuración (Prompt de intención)
              </label>
              <textarea
                rows={2}
                value={editing.intent_prompt}
                onChange={(e) => setEditing({ ...editing, intent_prompt: e.target.value })}
                placeholder="Ej. Evaluar liderazgo, comunicación y trabajo en equipo con escala 1-5 y umbral de alerta 80%."
              />
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  onClick={handleInterpretPrompt}
                  disabled={interpreting || !editing.intent_prompt?.trim()}
                >
                  <Sparkles size={14} />
                  <span>{interpreting ? "Interpretando…" : "Interpretar Prompt"}</span>
                </button>
                {promptNotes && <span style={{ fontSize: 12, color: "var(--color-primary)" }}>{promptNotes}</span>}
              </div>
            </div>

            {/* Report Config Toggles */}
            <div>
              <label className="field-label">Configuración de Reporte</label>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
                {[
                  ["show_radar", "Mostrar Radar"],
                  ["show_heatmap", "Mostrar Mapa de Calor"],
                  ["show_gap_analysis", "Análisis de Brechas"],
                  ["show_open_answers", "Comentarios Abiertos"],
                ].map(([key, label]) => (
                  <label key={key} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(editing.report_config?.[key])}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          report_config: { ...editing.report_config, [key]: e.target.checked },
                        })
                      }
                    />
                    {label}
                  </label>
                ))}
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 12, color: "var(--text-secondary)" }}>Umbral alerta (%):</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    style={{ width: 72 }}
                    value={editing.report_config?.alert_threshold ?? 80}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        report_config: {
                          ...editing.report_config,
                          alert_threshold: Number(e.target.value),
                        },
                      })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Competency subset checkboxes for 180/360 */}
            {(editing.category === "EVAL_180" || editing.category === "EVAL_360") && allDimensionNames.length > 0 && (
              <div>
                <label className="field-label">
                  Subconjunto de Competencias Activas ({allDimensionNames.filter((d) => selectedDimensions[d] !== false).length}/{allDimensionNames.length})
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 8 }}>
                  {allDimensionNames.map((dim) => (
                    <label
                      key={dim}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "6px 10px",
                        borderRadius: 8,
                        background: "var(--bg-secondary)",
                        fontSize: 12,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={selectedDimensions[dim] !== false}
                        onChange={(e) =>
                          setSelectedDimensions((prev) => ({ ...prev, [dim]: e.target.checked }))
                        }
                      />
                      <span>{dim}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* Questions Editor */}
            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <label className="field-label" style={{ marginBottom: 0 }}>
                  Reactivos ({editing.questions?.length || 0})
                </label>
                <button type="button" className="btn btn-secondary btn-sm" onClick={handleAddQuestion}>
                  <Plus size={14} /> Agregar reactivo
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxHeight: 420, overflowY: "auto" }}>
                {(editing.questions || []).map((q, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: "1px solid var(--border-color)",
                      background: "var(--bg-secondary)",
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr 140px 36px",
                      gap: 8,
                      alignItems: "start",
                    }}
                  >
                    <div>
                      <label className="field-label">1ra persona (Autoevaluación / Clima)</label>
                      <input
                        type="text"
                        value={q.text_first_person || q.text || ""}
                        onChange={(e) => updateQuestion(idx, "text_first_person", e.target.value)}
                        placeholder="Ej. Me comunico con claridad…"
                      />
                    </div>
                    <div>
                      <label className="field-label">3ra persona (Jefe / Par / Colaborador)</label>
                      <input
                        type="text"
                        value={q.text_third_person || ""}
                        onChange={(e) => updateQuestion(idx, "text_third_person", e.target.value)}
                        placeholder="Ej. Se comunica con claridad…"
                      />
                    </div>
                    <div>
                      <label className="field-label">Dimensión / Tipo</label>
                      <input
                        type="text"
                        value={q.dimension || ""}
                        onChange={(e) => updateQuestion(idx, "dimension", e.target.value)}
                        placeholder="Indicador"
                        style={{ marginBottom: 6 }}
                      />
                      <select
                        value={q.question_type || "likert"}
                        onChange={(e) => updateQuestion(idx, "question_type", e.target.value)}
                      >
                        <option value="likert">Escala</option>
                        <option value="open">Abierta</option>
                        <option value="area_select">Selección Área</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      style={{ marginTop: 22 }}
                      onClick={() => removeQuestion(idx)}
                      aria-label="Eliminar reactivo"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setEditing(null)}>
                Cancelar
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} />
                <span>{saving ? "Guardando…" : "Guardar plantilla"}</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="glass-card">
            <div className="section-title">
              <ClipboardList size={18} color="var(--color-primary)" />
              <span>Plantillas Disponibles ({templates.length})</span>
            </div>

            {loading ? (
              <div className="empty-state">Cargando plantillas…</div>
            ) : templates.length === 0 ? (
              <div className="empty-state">No hay plantillas creadas todavía.</div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Categoría</th>
                      <th>Reactivos</th>
                      <th>Descripción</th>
                      <th style={{ textAlign: "right" }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {templates.map((tpl) => (
                      <tr key={tpl.id}>
                        <td style={{ fontWeight: 600 }}>{tpl.name}</td>
                        <td>
                          <span className="badge badge-info">{tpl.category}</span>
                        </td>
                        <td>{tpl.questions?.length ?? tpl.question_count ?? 0}</td>
                        <td style={{ color: "var(--text-secondary)" }}>{tpl.description || "—"}</td>
                        <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ marginRight: 6 }}
                            onClick={() => startEdit(tpl)}
                          >
                            <Edit2 size={13} /> Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(tpl)}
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
        )}
      </main>
    </div>
  );
}
