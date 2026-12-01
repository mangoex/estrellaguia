import React from "react";
import {
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

const DEFAULT_COLORS = ["#008B6B", "#f59e0b", "#0284c7", "#8b5cf6", "#ec4899"];

/**
 * Reusable RadarChart supporting:
 * - 1 series (single campaign)
 * - 2 series (historical comparison)
 * - Multi-role 360° series (Autoevaluación, Jefe, Pares, Colaboradores)
 */
export default function RadarComparison({
  data = [],
  series = [],
  angleKey = "label",
  domain = [0, 100],
  height = 340,
  unit = "",
}) {
  if (!data || data.length === 0) {
    return (
      <div className="empty-state" style={{ padding: "32px 12px" }}>
        No hay suficientes datos para mostrar el gráfico de radar.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={data} outerRadius="72%">
          <PolarGrid stroke="var(--border-color)" />
          <PolarAngleAxis
            dataKey={angleKey}
            tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
          />
          <PolarRadiusAxis
            domain={domain}
            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--bg-primary)",
              borderColor: "var(--border-color)",
              borderRadius: 10,
              fontSize: 12,
            }}
            formatter={(val, name) => [
              val !== null && val !== undefined ? `${Number(val).toFixed(1)}${unit}` : "Sin datos",
              name,
            ]}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {series.map((s, idx) => {
            const color = s.color || DEFAULT_COLORS[idx % DEFAULT_COLORS.length];
            return (
              <Radar
                key={s.dataKey}
                name={s.name}
                dataKey={s.dataKey}
                stroke={color}
                fill={color}
                fillOpacity={s.fillOpacity ?? (idx === 0 ? 0.28 : 0.14)}
                strokeWidth={2}
              />
            );
          })}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
