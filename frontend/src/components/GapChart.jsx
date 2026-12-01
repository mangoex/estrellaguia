import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getGapClassification } from "../utils/classification";

/**
 * Recharts bar chart comparing Autoevaluación vs Promedio Externo
 * plus gap badges (Punto ciego >= 0.5 / Fortaleza oculta <= -0.5).
 */
export default function GapChart({ data = [] }) {
  if (!data || data.length === 0) {
    return (
      <div className="empty-state" style={{ padding: "28px 12px" }}>
        No hay datos de autoevaluación y evaluadores externos para calcular brechas.
      </div>
    );
  }

  const chartData = data.map((item) => {
    const label = item.competency || item.dimension || item.name || "Competencia";
    return {
      shortLabel: label.length > 20 ? `${label.slice(0, 18)}…` : label,
      fullLabel: label,
      auto_avg: item.auto_avg ?? null,
      external_avg: item.external_avg ?? null,
      gap: item.gap ?? null,
    };
  });

  const notableGaps = data.filter((item) => Math.abs(Number(item.gap ?? 0)) >= 0.5);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ width: "100%", height: 320 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 32 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
            <XAxis
              dataKey="shortLabel"
              tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
              angle={-20}
              textAnchor="end"
              interval={0}
            />
            <YAxis domain={[0, 5]} tick={{ fill: "var(--text-secondary)", fontSize: 11 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--bg-primary)",
                borderColor: "var(--border-color)",
                borderRadius: 10,
                fontSize: 12,
              }}
              labelFormatter={(_, payload) => payload?.[0]?.payload?.fullLabel || ""}
              formatter={(value, name) => [
                value !== null && value !== undefined ? Number(value).toFixed(2) : "Sin datos",
                name,
              ]}
            />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="auto_avg" name="Autoevaluación" fill="#008B6B" radius={[4, 4, 0, 0]} />
            <Bar dataKey="external_avg" name="Promedio Externo" fill="#0284c7" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {notableGaps.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {notableGaps.map((g, idx) => {
            const cls = getGapClassification(g.gap);
            const sign = Number(g.gap) > 0 ? "+" : "";
            return (
              <div
                key={`${g.competency || g.dimension}-${idx}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "6px 10px",
                  borderRadius: 8,
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  fontSize: 12,
                }}
              >
                <strong>{g.competency || g.dimension}</strong>
                <span className={`badge ${cls.badgeClass}`}>
                  {cls.label} ({sign}{Number(g.gap).toFixed(2)})
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
