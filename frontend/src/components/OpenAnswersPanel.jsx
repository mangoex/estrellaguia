import React, { useState } from "react";
import { MessageSquareText, Sparkles } from "lucide-react";
import api from "../utils/api";

/**
 * Displays open-text answers grouped by question or role
 * and provides an optional AI executive summary trigger.
 */
export default function OpenAnswersPanel({
  campaignId,
  area = "",
  targetId = null,
  groups = [],
  onSummaryGenerated,
}) {
  const [summary, setSummary] = useState(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState("");

  const handleSummarize = async () => {
    if (!campaignId) return;
    setLoadingAi(true);
    setAiError("");
    try {
      const payload = { campaign_id: Number(campaignId) };
      if (area) payload.area = area;
      if (targetId) payload.target_id = Number(targetId);
      const res = await api.post("/api/ai/summarize-open-answers", payload);
      setSummary(res.data);
      if (onSummaryGenerated) onSummaryGenerated(res.data);
    } catch (err) {
      setAiError(err.response?.data?.detail || "No se pudo generar el resumen de comentarios.");
    } finally {
      setLoadingAi(false);
    }
  };

  const normalizedGroups = (groups || []).filter((g) => (g.answers || g.items || []).length > 0);

  return (
    <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
        <div className="section-title" style={{ marginBottom: 0 }}>
          <MessageSquareText size={18} color="var(--color-primary)" />
          <span>Comentarios y Respuestas Abiertas</span>
        </div>
        {campaignId && normalizedGroups.length > 0 && (
          <button
            type="button"
            className="btn btn-accent btn-sm"
            onClick={handleSummarize}
            disabled={loadingAi}
          >
            <Sparkles size={14} />
            <span>{loadingAi ? "Analizando comentarios…" : "Generar Resumen Ejecutivo (IA)"}</span>
          </button>
        )}
      </div>

      {aiError && <div className="alert-banner alert-banner--error">{aiError}</div>}

      {summary && (
        <div
          style={{
            padding: 14,
            borderRadius: 10,
            background: "color-mix(in srgb, var(--color-primary) 8%, transparent)",
            border: "1px solid color-mix(in srgb, var(--color-primary) 25%, transparent)",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <strong style={{ fontSize: 13, color: "var(--color-primary)" }}>
              Resumen Ejecutivo ({summary.mode === "gemini" ? "Gemini IA" : "Análisis determinista"})
            </strong>
          </div>
          <p style={{ fontSize: 13, color: "var(--text-primary)", lineHeight: 1.6 }}>
            {summary.summary}
          </p>
          {Array.isArray(summary.themes) && summary.themes.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {summary.themes.map((t, i) => (
                <span key={i} className="badge badge-info">
                  {typeof t === "string" ? t : t.theme || t.label}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {normalizedGroups.length === 0 ? (
        <div className="empty-state" style={{ padding: "24px 12px" }}>
          Aún no se registran comentarios abiertos para los filtros seleccionados.
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {normalizedGroups.map((group, idx) => {
            const answers = group.answers || group.items || [];
            return (
              <div
                key={idx}
                style={{
                  padding: 14,
                  borderRadius: 10,
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 8, color: "var(--text-primary)" }}>
                  {group.title || group.question || group.question_text || "Comentarios"} ({answers.length})
                </div>
                <ul style={{ paddingLeft: 18, display: "flex", flexDirection: "column", gap: 6 }}>
                  {answers.map((ans, aIdx) => {
                    const text = typeof ans === "string" ? ans : ans.text || ans.comment || ans.value || "";
                    const meta = typeof ans === "object" && ans.area ? ` — ${ans.area}` : "";
                    return (
                      <li key={aIdx} style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                        {text}
                        {meta && <span style={{ color: "var(--text-muted)", fontSize: 11 }}>{meta}</span>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
