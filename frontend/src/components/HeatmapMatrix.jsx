import React from "react";
import { getClimaSemaphore, get360Classification } from "../utils/classification";

/**
 * Interactive color-coded matrix supporting:
 * - mode="clima": Área × Indicador (% favorabilidad, <80 red, 80-89 amber, >=90 emerald)
 * - mode="360":   Competencia × Rol (1–5 scale, <3.5 red, 3.5-3.99 amber, >=4.0 emerald)
 *
 * Accepts rows = [{ rowLabel, values: { [colKey]: number | null }, counts?: { [colKey]: number } }]
 * and columns = [{ key, label }].
 */
export default function HeatmapMatrix({
  rows = [],
  columns = [],
  mode = "clima",
  rowHeaderLabel = "Área",
  threshold = 80,
}) {
  if (!rows.length || !columns.length) {
    return (
      <div className="empty-state" style={{ padding: "28px 12px" }}>
        No hay datos suficientes para construir el mapa de calor.
      </div>
    );
  }

  const getCellStyle = (val) => {
    if (val === null || val === undefined || Number.isNaN(Number(val))) {
      return { background: "var(--bg-secondary)", color: "var(--text-muted)" };
    }
    if (mode === "clima") {
      const sem = getClimaSemaphore(val, threshold);
      if (sem.level === "alert") return { background: "rgba(220, 38, 38, 0.16)", color: "#dc2626" };
      if (sem.level === "good") return { background: "rgba(217, 119, 6, 0.16)", color: "#b45309" };
      return { background: "rgba(0, 139, 107, 0.18)", color: "#008B6B" };
    }
    const cls = get360Classification(val);
    if (cls.level === "necesidad") return { background: "rgba(220, 38, 38, 0.16)", color: "#dc2626" };
    if (cls.level === "desarrollo") return { background: "rgba(217, 119, 6, 0.16)", color: "#b45309" };
    return { background: "rgba(0, 139, 107, 0.18)", color: "#008B6B" };
  };

  const formatVal = (val) => {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return "—";
    return mode === "clima" ? `${Number(val).toFixed(0)}%` : Number(val).toFixed(2);
  };

  return (
    <div className="table-wrap">
      <table className="heatmap-table">
        <thead>
          <tr>
            <th className="heatmap-row-header">{rowHeaderLabel}</th>
            {columns.map((col) => (
              <th key={col.key} title={col.label}>
                {col.label.length > 18 ? `${col.label.slice(0, 16)}…` : col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.rowLabel}>
              <th className="heatmap-row-header" style={{ fontWeight: 600, color: "var(--text-primary)" }}>
                {row.rowLabel}
                {row.n !== undefined && (
                  <span style={{ fontSize: 10, color: "var(--text-muted)", marginLeft: 6 }}>
                    (n={row.n})
                  </span>
                )}
              </th>
              {columns.map((col) => {
                const val = row.values?.[col.key];
                const cellCount = row.counts?.[col.key];
                const style = getCellStyle(val);
                return (
                  <td key={col.key}>
                    <div
                      className="heatmap-cell"
                      style={style}
                      title={`${row.rowLabel} · ${col.label}: ${formatVal(val)}${cellCount !== undefined ? ` (n=${cellCount})` : ""}`}
                    >
                      {formatVal(val)}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
