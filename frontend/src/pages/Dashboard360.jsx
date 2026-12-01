import React, { useEffect, useMemo, useState } from "react";
import {
  Award,
  Download,
  FileSpreadsheet,
  GitCompareArrows,
  Target,
  TrendingDown,
  Users,
} from "lucide-react";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ThemeToggle from "../components/ThemeToggle";
import RadarComparison from "../components/RadarComparison";
import HeatmapMatrix from "../components/HeatmapMatrix";
import GapChart from "../components/GapChart";
import OpenAnswersPanel from "../components/OpenAnswersPanel";
import { get360Classification, getGapClassification, ROLE_LABELS } from "../utils/classification";
import { generate360PdfReport } from "../utils/pdfGenerator";
import { useAuth } from "../context/AuthContext";

export default function Dashboard360() {
  const { organization } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [campaignId, setCampaignId] = useState("");
  const [viewMode, setViewMode] = useState("team"); // "team" | "individual"
  const [targetId, setTargetId] = useState("");
  const [areaFilter, setAreaFilter] = useState("");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [compareCampaignId, setCompareCampaignId] = useState("");

  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [aiSummary, setAiSummary] = useState(null);

  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        const res = await api.get("/api/campaigns");
        const all = Array.isArray(res.data) ? res.data : res.data?.items || [];
        const evals = all.filter((c) => c.category === "EVAL_180" || c.category === "EVAL_360");
        setCampaigns(evals);
        if (evals.length > 0) {
          setCampaignId(String(evals[0].id));
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err.response?.data?.detail || "Error al cargar campañas 180°/360°.");
        setLoading(false);
      }
    };
    loadCampaigns();
  }, []);

  useEffect(() => {
    if (!campaignId) return;
    const loadReport = async () => {
      setLoading(true);
      setError("");
      setAiSummary(null);
      try {
        const params = {};
        if (viewMode === "individual" && targetId) params.target_id = targetId;
        if (areaFilter) params.area = areaFilter;
        if (compareEnabled && compareCampaignId && compareCampaignId !== campaignId) {
          params.compare_campaign_id = compareCampaignId;
        }
        const res = await api.get(`/api/reports/360/${campaignId}`, { params });
        setReport(res.data);
        if (viewMode === "individual" && !targetId && res.data?.targets_summary?.length > 0) {
          setTargetId(String(res.data.targets_summary[0].target_id || res.data.targets_summary[0].id));
        }
      } catch (err) {
        setError(err.response?.data?.detail || "Error al cargar el reporte 180°/360°.");
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, [campaignId, viewMode, targetId, areaFilter, compareEnabled, compareCampaignId]);

  const handleExportExcel = async () => {
    if (!campaignId) return;
    try {
      const res = await api.get(`/api/reports/${campaignId}/export-excel`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `Evaluacion_360_${campaignId}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("No se pudo exportar el archivo Excel.");
    }
  };

  const competencies = useMemo(() => report?.competency_scores || [], [report]);

  const radarData = useMemo(() => {
    return competencies.slice(0, 12).map((c) => {
      const label = c.competency || c.dimension || c.name || "Competencia";
      return {
        label: label.length > 18 ? `${label.slice(0, 16)}…` : label,
        auto: c.auto_avg ?? c.by_role?.auto ?? null,
        jefe: c.jefe_avg ?? c.by_role?.jefe ?? null,
        par: c.par_avg ?? c.by_role?.par ?? null,
        colaborador: c.colaborador_avg ?? c.by_role?.colaborador ?? null,
      };
    });
  }, [competencies]);

  const radarSeries = [
    { dataKey: "auto", name: "Autoevaluación", color: "#008B6B" },
    { dataKey: "jefe", name: "Jefe inmediato", color: "#0284c7" },
    { dataKey: "par", name: "Pares", color: "#f59e0b" },
    { dataKey: "colaborador", name: "Colaboradores", color: "#8b5cf6" },
  ];

  const heatmapProps = useMemo(() => {
    const raw = report?.competency_role_heatmap || [];
    const roleCols = ["auto", "jefe", "par", "colaborador"].map((k) => ({
      key: k,
      label: ROLE_LABELS[k],
    }));

    if (raw.length > 0 && raw[0]?.values) {
      return {
        columns: roleCols,
        rows: raw.map((r) => ({ rowLabel: r.competency || r.dimension || r.rowLabel, values: r.values })),
      };
    }

    return {
      columns: roleCols,
      rows: competencies.map((c) => ({
        rowLabel: c.competency || c.dimension || c.name || "Competencia",
        values: {
          auto: c.auto_avg ?? c.by_role?.auto ?? null,
          jefe: c.jefe_avg ?? c.by_role?.jefe ?? null,
          par: c.par_avg ?? c.by_role?.par ?? null,
          colaborador: c.colaborador_avg ?? c.by_role?.colaborador ?? null,
        },
      })),
    };
  }, [report, competencies]);

  const groupedComments = useMemo(() => {
    const raw = report?.comments_grouped;
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.map((g) => ({
        title: ROLE_LABELS[g.role] || g.role || g.title || "Comentarios",
        answers: g.comments || g.answers || g.items || [],
      }));
    }
    return Object.entries(raw).map(([role, items]) => ({
      title: ROLE_LABELS[role] || role,
      answers: Array.isArray(items) ? items : [],
    }));
  }, [report]);

  const fortalezasCount = competencies.filter((c) => Number(c.overall_avg ?? c.global_avg ?? c.average ?? 0) >= 4.0).length;
  const necesidadesCount = competencies.filter((c) => Number(c.overall_avg ?? c.global_avg ?? c.average ?? 0) < 3.5).length;
  const globalCls = get360Classification(report?.global_average);

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard de Evaluación 180° / 360°</h1>
            <p className="page-subtitle">
              Competencias por rol evaluador, análisis de brechas y fortalezas vs. necesidades.
            </p>
          </div>
          <div className="header-actions">
            <ThemeToggle />
            <button type="button" className="btn btn-secondary" onClick={handleExportExcel} disabled={!report}>
              <FileSpreadsheet size={15} />
              <span>Excel</span>
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => generate360PdfReport(report, organization, aiSummary)}
              disabled={!report}
            >
              <Download size={15} />
              <span>PDF Ejecutivo</span>
            </button>
          </div>
        </div>

        {/* Selectors */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="filter-bar">
            <div>
              <label className="field-label">Campaña 180°/360°</label>
              <select
                value={campaignId}
                onChange={(e) => {
                  setCampaignId(e.target.value);
                  setTargetId("");
                }}
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Vista</label>
              <div style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${viewMode === "team" ? "btn-primary" : "btn-secondary"}`}
                  style={{ flex: 1 }}
                  onClick={() => setViewMode("team")}
                >
                  Equipo
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${viewMode === "individual" ? "btn-primary" : "btn-secondary"}`}
                  style={{ flex: 1 }}
                  onClick={() => setViewMode("individual")}
                >
                  Individual
                </button>
              </div>
            </div>

            {viewMode === "individual" && (
              <div>
                <label className="field-label">Evaluado</label>
                <select value={targetId} onChange={(e) => setTargetId(e.target.value)}>
                  <option value="">Selecciona persona…</option>
                  {(report?.targets_summary || []).map((t) => {
                    const idVal = t.target_id || t.id;
                    return (
                      <option key={idVal} value={idVal}>
                        {t.name || t.user_name} ({t.response_count ?? t.total_responses ?? 0} evals)
                      </option>
                    );
                  })}
                </select>
              </div>
            )}

            <div>
              <label className="field-label">Área</label>
              <select value={areaFilter} onChange={(e) => setAreaFilter(e.target.value)}>
                <option value="">Todas las áreas</option>
                {(report?.available_filters?.areas || organization?.areas || []).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", paddingTop: 10, borderTop: "1px solid var(--border-color)" }}>
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={compareEnabled}
                disabled={campaigns.length < 2}
                onChange={(e) => setCompareEnabled(e.target.checked)}
              />
              <GitCompareArrows size={15} color="var(--color-primary)" />
              <span>Comparar con periodo anterior</span>
            </label>
            {compareEnabled && (
              <select
                style={{ maxWidth: 320 }}
                value={compareCampaignId}
                onChange={(e) => setCompareCampaignId(e.target.value)}
              >
                <option value="">Selecciona campaña anterior…</option>
                {campaigns
                  .filter((c) => String(c.id) !== campaignId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>{c.title}</option>
                  ))}
              </select>
            )}
          </div>
        </div>

        {error && <div className="alert-banner alert-banner--error">{error}</div>}

        {loading ? (
          <div className="glass-card empty-state">Cargando evaluación 180°/360°…</div>
        ) : !report ? (
          <div className="glass-card empty-state">No hay campañas 180°/360° registradas.</div>
        ) : (
          <>
            {/* KPIs */}
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">
                  <Target size={14} color="var(--color-primary)" /> Promedio Global
                </span>
                <div className="kpi-value" style={{ color: globalCls.color }}>
                  {Number(report.global_average ?? 0).toFixed(2)}
                </div>
                <div>
                  <span className={`badge ${globalCls.badgeClass}`}>{globalCls.label}</span>
                </div>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">
                  <Users size={14} color="var(--color-primary)" /> Evaluaciones Recibidas
                </span>
                <div className="kpi-value">{report.total_responses ?? 0}</div>
                <span className="kpi-meta">
                  {Object.entries(report.role_counts || {})
                    .map(([r, n]) => `${ROLE_LABELS[r] || r}: ${n}`)
                    .join(" · ") || "Sin desglose"}
                </span>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">
                  <Award size={14} color="#008B6B" /> Fortalezas (≥ 4.0)
                </span>
                <div className="kpi-value" style={{ color: "#008B6B" }}>{fortalezasCount}</div>
                <span className="kpi-meta">De {competencies.length} competencias</span>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">
                  <TrendingDown size={14} color="#dc2626" /> Necesidades (&lt; 3.5)
                </span>
                <div className="kpi-value" style={{ color: necesidadesCount > 0 ? "#dc2626" : "var(--color-success)" }}>
                  {necesidadesCount}
                </div>
                <span className="kpi-meta">Áreas de oportunidad prioritarias</span>
              </div>
            </div>

            {/* Multi-Role Radar + Gap Chart */}
            <div className="charts-grid">
              <div className="glass-card">
                <div className="section-title">Radar por Rol Evaluador</div>
                <RadarComparison data={radarData} series={radarSeries} domain={[0, 5]} />
              </div>

              <div className="glass-card">
                <div className="section-title">Análisis de Brechas (Auto vs. Externo)</div>
                <GapChart data={report.gap_analysis || []} />
              </div>
            </div>

            {/* Heatmap Competencia x Rol */}
            <div className="glass-card">
              <div className="section-title">Mapa de Calor: Competencia × Rol Evaluador</div>
              <HeatmapMatrix
                rows={heatmapProps.rows}
                columns={heatmapProps.columns}
                mode="360"
                rowHeaderLabel="Competencia"
              />
            </div>

            {/* Talipot-style Competency Table */}
            <div className="glass-card">
              <div className="section-title">Tabla de Competencias (Clasificación Talipot)</div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Competencia</th>
                      <th style={{ textAlign: "center" }}>Auto</th>
                      <th style={{ textAlign: "center" }}>Externo</th>
                      <th style={{ textAlign: "center" }}>Global</th>
                      <th style={{ textAlign: "center" }}>Brecha</th>
                      <th style={{ textAlign: "center" }}>Clasificación</th>
                    </tr>
                  </thead>
                  <tbody>
                    {competencies.map((c, idx) => {
                      const autoVal = c.auto_avg ?? c.by_role?.auto;
                      const extVal = c.external_avg;
                      const globalVal = c.overall_avg ?? c.global_avg ?? extVal ?? c.average ?? 0;
                      const gapVal = c.gap ?? (autoVal != null && extVal != null ? autoVal - extVal : null);
                      const cls = get360Classification(globalVal);
                      const gapCls = getGapClassification(gapVal);
                      return (
                        <tr key={idx}>
                          <td style={{ fontWeight: 600 }}>{c.competency || c.dimension || c.name}</td>
                          <td style={{ textAlign: "center" }}>{autoVal != null ? Number(autoVal).toFixed(2) : "—"}</td>
                          <td style={{ textAlign: "center" }}>{extVal != null ? Number(extVal).toFixed(2) : "—"}</td>
                          <td style={{ textAlign: "center", fontWeight: 700 }}>{Number(globalVal).toFixed(2)}</td>
                          <td style={{ textAlign: "center" }}>
                            {gapVal != null ? (
                              <span className={`badge ${gapCls.badgeClass}`}>
                                {Number(gapVal) > 0 ? "+" : ""}{Number(gapVal).toFixed(2)} · {gapCls.label}
                              </span>
                            ) : (
                              "—"
                            )}
                          </td>
                          <td style={{ textAlign: "center" }}>
                            <span className={`badge ${cls.badgeClass}`}>{cls.label}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Qualitative Comments + AI Summary */}
            <OpenAnswersPanel
              campaignId={campaignId}
              area={areaFilter}
              targetId={viewMode === "individual" ? targetId : null}
              groups={groupedComments}
              onSummaryGenerated={setAiSummary}
            />
          </>
        )}
      </main>
    </div>
  );
}
