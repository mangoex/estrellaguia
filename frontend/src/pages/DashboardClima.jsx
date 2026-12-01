import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart2,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Download,
  FileSpreadsheet,
  GitCompareArrows,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import api from "../utils/api";
import Sidebar from "../components/Sidebar";
import ThemeToggle from "../components/ThemeToggle";
import RadarComparison from "../components/RadarComparison";
import HeatmapMatrix from "../components/HeatmapMatrix";
import OpenAnswersPanel from "../components/OpenAnswersPanel";
import { getClimaSemaphore } from "../utils/classification";
import { buildReportPeriod } from "../utils/reportPeriod";
import { generateClimaPdfReport } from "../utils/pdfGenerator";
import { useAuth } from "../context/AuthContext";

const PIE_COLORS = ["#008B6B", "#C7E678", "#0284c7", "#f59e0b", "#8b5cf6", "#ec4899"];

export default function DashboardClima() {
  const { organization } = useAuth();
  const [campaigns, setCampaigns] = useState([]);
  const [campaignId, setCampaignId] = useState("");
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [compareCampaignId, setCompareCampaignId] = useState("");
  const [filters, setFilters] = useState({
    area: "",
    position: "",
    start_date: "",
    end_date: "",
  });
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedIndicators, setExpandedIndicators] = useState({});
  const [aiSummary, setAiSummary] = useState(null);

  useEffect(() => {
    const loadCampaigns = async () => {
      try {
        const res = await api.get("/api/campaigns");
        const all = Array.isArray(res.data) ? res.data : res.data?.items || [];
        const clima = all.filter(
          (c) => c.category === "CLIMA_LABORAL" || c.category === "PERSONALIZADA" || !c.category
        );
        setCampaigns(clima);
        if (clima.length > 0) {
          setCampaignId(String(clima[0].id));
        } else {
          setLoading(false);
        }
      } catch (err) {
        setError(err.response?.data?.detail || "Error al cargar campañas de Clima Laboral.");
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
        if (filters.area) params.area = filters.area;
        if (filters.position) params.position = filters.position;
        if (filters.start_date) params.start_date = filters.start_date;
        if (filters.end_date) params.end_date = filters.end_date;
        if (compareEnabled && compareCampaignId && compareCampaignId !== campaignId) {
          params.compare_campaign_id = compareCampaignId;
        }
        const res = await api.get(`/api/reports/clima/${campaignId}`, { params });
        setReport(res.data);
      } catch (err) {
        setError(err.response?.data?.detail || "Error al cargar el reporte de Clima Laboral.");
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, [campaignId, filters, compareEnabled, compareCampaignId]);

  const handleExportExcel = async () => {
    if (!campaignId) return;
    try {
      const res = await api.get(`/api/reports/${campaignId}/export-excel`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.download = `Clima_Laboral_${campaignId}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch {
      setError("No se pudo descargar el archivo Excel.");
    }
  };

  const threshold = report?.alert_threshold ?? 80;
  const periodInfo = useMemo(() => buildReportPeriod(report?.campaign), [report]);

  const indicatorList = useMemo(() => {
    return (report?.indicator_averages || []).map((ind) => ({
      name: ind.indicator || ind.name || ind.dimension || "Indicador",
      score: Number(ind.score_pct ?? ind.average_pct ?? ind.score ?? 0),
      count: ind.count ?? ind.n,
    }));
  }, [report]);

  const radarData = useMemo(() => {
    const compMap = {};
    (report?.comparison?.indicator_averages || []).forEach((ind) => {
      const key = ind.indicator || ind.name || ind.dimension;
      compMap[key] = Number(ind.score_pct ?? ind.average_pct ?? ind.score ?? 0);
    });
    return indicatorList.map((ind) => ({
      label: ind.name.length > 20 ? `${ind.name.slice(0, 18)}…` : ind.name,
      current: ind.score,
      ...(report?.comparison ? { previous: compMap[ind.name] ?? null } : {}),
    }));
  }, [indicatorList, report]);

  const radarSeries = useMemo(() => {
    const base = [{ dataKey: "current", name: report?.campaign?.title || "Campaña actual", color: "#008B6B" }];
    if (report?.comparison) {
      base.push({
        dataKey: "previous",
        name: report.comparison.campaign?.title || "Campaña comparativa",
        color: "#f59e0b",
      });
    }
    return base;
  }, [report]);

  const heatmapProps = useMemo(() => {
    const raw = report?.area_indicator_heatmap || [];
    if (!raw.length) return { rows: [], columns: [] };
    if (raw[0]?.values) {
      const colKeys = new Set();
      raw.forEach((r) => Object.keys(r.values || {}).forEach((k) => colKeys.add(k)));
      return {
        columns: Array.from(colKeys).map((k) => ({ key: k, label: k })),
        rows: raw.map((r) => ({ rowLabel: r.area || r.rowLabel, values: r.values, n: r.n })),
      };
    }
    const cols = new Set();
    const rowMap = {};
    raw.forEach((item) => {
      const area = item.area || "Sin área";
      const ind = item.indicator || item.dimension || "Indicador";
      cols.add(ind);
      if (!rowMap[area]) rowMap[area] = { rowLabel: area, values: {}, counts: {} };
      rowMap[area].values[ind] = item.score_pct ?? item.score ?? null;
      if (item.n !== undefined) rowMap[area].counts[ind] = item.n;
    });
    return {
      columns: Array.from(cols).map((k) => ({ key: k, label: k })),
      rows: Object.values(rowMap),
    };
  }, [report]);

  const questionsByIndicator = useMemo(() => {
    const grouped = {};
    (report?.question_averages || []).forEach((q) => {
      const key = q.indicator || q.dimension || "General";
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(q);
    });
    return grouped;
  }, [report]);

  const globalSem = getClimaSemaphore(report?.global_score_pct, threshold);
  const criticalList = report?.critical_indicators_by_area || report?.indicator_alerts || [];
  const areaMentions = report?.area_mentions || [];
  const satisfactionDist = report?.satisfaction_distribution || [];

  return (
    <div className="app-container">
      <Sidebar />
      <main className="main-content">
        <div className="page-header">
          <div>
            <h1 className="page-title">Dashboard de Clima Laboral</h1>
            <p className="page-subtitle">
              Indicadores de favorabilidad, mapa de calor por área y focos rojos (&lt;{threshold}%).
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
              onClick={() => generateClimaPdfReport(report, organization, aiSummary)}
              disabled={!report}
            >
              <Download size={15} />
              <span>PDF Ejecutivo</span>
            </button>
          </div>
        </div>

        {/* Campaign & Filters Card */}
        <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="filter-bar">
            <div>
              <label className="field-label">Campaña</label>
              <select value={campaignId} onChange={(e) => setCampaignId(e.target.value)}>
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Área</label>
              <select
                value={filters.area}
                onChange={(e) => setFilters((f) => ({ ...f, area: e.target.value }))}
              >
                <option value="">Todas las áreas</option>
                {(report?.available_filters?.areas || organization?.areas || []).map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Puesto</label>
              <select
                value={filters.position}
                onChange={(e) => setFilters((f) => ({ ...f, position: e.target.value }))}
              >
                <option value="">Todos los puestos</option>
                {(report?.available_filters?.positions || []).map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Desde</label>
              <input
                type="date"
                value={filters.start_date}
                onChange={(e) => setFilters((f) => ({ ...f, start_date: e.target.value }))}
              />
            </div>
            <div>
              <label className="field-label">Hasta</label>
              <input
                type="date"
                value={filters.end_date}
                onChange={(e) => setFilters((f) => ({ ...f, end_date: e.target.value }))}
              />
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
              <span>Comparar con otra campaña histórica</span>
            </label>
            {compareEnabled && (
              <select
                style={{ maxWidth: 320 }}
                value={compareCampaignId}
                onChange={(e) => setCompareCampaignId(e.target.value)}
              >
                <option value="">Selecciona campaña base…</option>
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
          <div className="glass-card empty-state">Cargando resultados de Clima Laboral…</div>
        ) : !report ? (
          <div className="glass-card empty-state">No hay campañas de Clima Laboral disponibles.</div>
        ) : (
          <>
            {/* KPIs */}
            <div className="kpi-grid">
              <div className="kpi-card">
                <span className="kpi-label">
                  <TrendingUp size={14} color="var(--color-primary)" /> Favorabilidad Global
                </span>
                <div className="kpi-value" style={{ color: globalSem.color }}>
                  {Number(report.global_score_pct ?? 0).toFixed(1)}%
                </div>
                <div>
                  <span className={`badge ${globalSem.badgeClass}`}>{globalSem.label}</span>
                </div>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">
                  <Users size={14} color="var(--color-primary)" /> Respuestas Recibidas
                </span>
                <div className="kpi-value">{report.total_responses ?? 0}</div>
                <span className="kpi-meta">
                  {report.comparison
                    ? `vs ${report.comparison.total_responses ?? 0} en comparativo`
                    : "Participantes válidos"}
                </span>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">
                  <AlertTriangle size={14} color="#dc2626" /> Indicadores en Alerta
                </span>
                <div className="kpi-value" style={{ color: (report.indicator_alerts || []).length > 0 ? "#dc2626" : "var(--color-success)" }}>
                  {(report.indicator_alerts || []).length}
                </div>
                <span className="kpi-meta">Umbral de alerta: &lt;{threshold}%</span>
              </div>

              <div className="kpi-card">
                <span className="kpi-label">
                  <CalendarDays size={14} color="var(--color-primary)" /> {periodInfo.closeLabel}
                </span>
                <div style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>{periodInfo.closeDateText}</div>
                <span className="kpi-meta">{periodInfo.periodText}</span>
              </div>
            </div>

            {/* Radar + Ranking Bars */}
            <div className="charts-grid">
              <div className="glass-card">
                <div className="section-title">Perfil de Indicadores (Radar)</div>
                <RadarComparison data={radarData} series={radarSeries} domain={[0, 100]} unit="%" />
              </div>

              <div className="glass-card">
                <div className="section-title">
                  <BarChart2 size={18} color="var(--color-primary)" />
                  <span>Ranking de Indicadores (Línea de alerta {threshold}%)</span>
                </div>
                <div style={{ width: "100%", height: 340 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={indicatorList}
                      layout="vertical"
                      margin={{ top: 6, right: 20, left: 20, bottom: 6 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                      <XAxis type="number" domain={[0, 100]} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={130}
                        tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                      />
                      <Tooltip formatter={(v) => [`${Number(v).toFixed(1)}%`, "Favorabilidad"]} />
                      <ReferenceLine x={threshold} stroke="#dc2626" strokeDasharray="4 4" label={{ value: `${threshold}%`, fill: "#dc2626", fontSize: 11 }} />
                      <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                        {indicatorList.map((entry, idx) => (
                          <Cell key={idx} fill={getClimaSemaphore(entry.score, threshold).color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Heatmap Área x Indicador */}
            <div className="glass-card">
              <div className="section-title">Mapa de Calor: Área × Indicador</div>
              <HeatmapMatrix
                rows={heatmapProps.rows}
                columns={heatmapProps.columns}
                mode="clima"
                rowHeaderLabel="Área"
                threshold={threshold}
              />
            </div>

            {/* Focos Rojos */}
            <div className="glass-card">
              <div className="section-title" style={{ color: "#dc2626" }}>
                <AlertTriangle size={18} />
                <span>Focos Rojos (&lt;{threshold}%)</span>
              </div>
              {criticalList.length === 0 ? (
                <p style={{ fontSize: 13, color: "var(--color-success)", fontWeight: 600 }}>
                  Todos los indicadores superan el umbral del {threshold}%.
                </p>
              ) : (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 10 }}>
                  {criticalList.map((item, idx) => {
                    const isLowSample = item.low_sample || (item.n !== undefined && item.n < 3);
                    const scoreVal = item.score_pct ?? item.score ?? 0;
                    return (
                      <div
                        key={idx}
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: "var(--color-danger-bg)",
                          border: "1px solid rgba(220, 38, 38, 0.25)",
                          display: "flex",
                          flexDirection: "column",
                          gap: 4,
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                          <strong style={{ fontSize: 13, color: "var(--text-primary)" }}>
                            {item.indicator || item.name || item.dimension}
                          </strong>
                          <span className="badge badge-danger">{Number(scoreVal).toFixed(1)}%</span>
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, color: "var(--text-secondary)" }}>
                          <span>{item.area || "Global"}</span>
                          {isLowSample && <span className="badge badge-warning">Muestra reducida (n&lt;3)</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Area Mentions + Satisfaction Distribution */}
            {(areaMentions.length > 0 || satisfactionDist.length > 0) && (
              <div className="charts-grid">
                <div className="glass-card">
                  <div className="section-title">Menciones de Áreas</div>
                  {areaMentions.length === 0 ? (
                    <div className="empty-state">Sin menciones registradas.</div>
                  ) : (
                    <div style={{ width: "100%", height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={areaMentions}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                          <XAxis dataKey="area" tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                          <YAxis tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" name="Menciones" fill="#008B6B" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="glass-card">
                  <div className="section-title">Distribución de Satisfacción</div>
                  {satisfactionDist.length === 0 ? (
                    <div className="empty-state">Sin datos de satisfacción.</div>
                  ) : (
                    <div style={{ width: "100%", height: 260 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={satisfactionDist}
                            dataKey="count"
                            nameKey="label"
                            cx="50%"
                            cy="50%"
                            outerRadius={88}
                            label
                          >
                            {satisfactionDist.map((_, idx) => (
                              <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Expandable Question Accordion */}
            <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <div className="section-title" style={{ marginBottom: 4 }}>
                Detalle por Reactivo (Acordeón por Indicador)
              </div>
              {Object.keys(questionsByIndicator).length === 0 ? (
                <div className="empty-state">Sin promedios por reactivo disponibles.</div>
              ) : (
                Object.entries(questionsByIndicator).map(([indName, qs]) => {
                  const isOpen = Boolean(expandedIndicators[indName]);
                  const indMeta = indicatorList.find((i) => i.name === indName);
                  const sem = getClimaSemaphore(indMeta?.score, threshold);
                  return (
                    <div key={indName} className="accordion-item">
                      <button
                        type="button"
                        className="accordion-trigger"
                        onClick={() =>
                          setExpandedIndicators((prev) => ({ ...prev, [indName]: !prev[indName] }))
                        }
                      >
                        <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span>{indName}</span>
                          {indMeta && (
                            <span className={`badge ${sem.badgeClass}`}>
                              {indMeta.score.toFixed(1)}%
                            </span>
                          )}
                        </span>
                        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                      {isOpen && (
                        <div className="accordion-body">
                          <table className="data-table">
                            <thead>
                              <tr>
                                <th>Reactivo</th>
                                <th style={{ width: 110, textAlign: "center" }}>Favorabilidad</th>
                              </tr>
                            </thead>
                            <tbody>
                              {qs.map((q, idx) => {
                                const qScore = q.score_pct ?? q.average_pct ?? q.score ?? 0;
                                const qSem = getClimaSemaphore(qScore, threshold);
                                return (
                                  <tr key={q.question_id || idx}>
                                    <td>{q.text || q.question || q.text_first_person}</td>
                                    <td style={{ textAlign: "center" }}>
                                      <span className={`badge ${qSem.badgeClass}`}>
                                        {Number(qScore).toFixed(1)}%
                                      </span>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            {/* Open Answers + AI Summary */}
            <OpenAnswersPanel
              campaignId={campaignId}
              area={filters.area}
              groups={report.open_answers || []}
              onSummaryGenerated={setAiSummary}
            />
          </>
        )}
      </main>
    </div>
  );
}
