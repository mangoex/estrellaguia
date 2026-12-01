import pdfMake from "pdfmake/build/pdfmake";
import * as pdfFonts from "pdfmake/build/vfs_fonts";
import { buildReportPeriod, formatDateEsMx } from "./reportPeriod";
import { getClimaSemaphore, get360Classification, getGapClassification, ROLE_LABELS } from "./classification";

// Attach virtual font filesystem across pdfmake v0.2 builds
const vfs =
  pdfFonts?.pdfMake?.vfs ||
  pdfFonts?.default?.pdfMake?.vfs ||
  pdfFonts?.vfs ||
  pdfFonts?.default;

if (vfs) {
  pdfMake.vfs = vfs;
}

const BRAND_PRIMARY = "#008B6B";
const BRAND_DARK = "#0b241e";
const BRAND_MUTED = "#475569";

function buildHeaderBlock(title, subtitle, organization, periodInfo) {
  const orgName = organization?.name || "Estrella Guía I.A.P.";
  const primary = organization?.primary_color || BRAND_PRIMARY;

  return [
    {
      columns: [
        {
          width: "*",
          stack: [
            { text: orgName.toUpperCase(), fontSize: 10, bold: true, color: primary },
            { text: title, fontSize: 18, bold: true, color: BRAND_DARK, margin: [0, 3, 0, 2] },
            { text: subtitle, fontSize: 10, color: BRAND_MUTED },
          ],
        },
        {
          width: "auto",
          alignment: "right",
          stack: [
            { text: `Periodo: ${periodInfo.periodText}`, fontSize: 9, bold: true, color: BRAND_DARK },
            { text: `${periodInfo.closeLabel}: ${periodInfo.closeDateText}`, fontSize: 8.5, color: BRAND_MUTED, margin: [0, 2, 0, 0] },
            { text: `Generado: ${formatDateEsMx(new Date())}`, fontSize: 8.5, color: BRAND_MUTED, margin: [0, 2, 0, 0] },
          ],
        },
      ],
      margin: [0, 0, 0, 12],
    },
    {
      canvas: [{ type: "line", x1: 0, y1: 0, x2: 515, y2: 0, lineWidth: 2, lineColor: primary }],
      margin: [0, 0, 0, 14],
    },
  ];
}

/**
 * Generates and downloads an executive Clima Laboral PDF report.
 */
export function generateClimaPdfReport(report, organization = null, aiSummary = null) {
  if (!report) return;
  const campaign = report.campaign || {};
  const periodInfo = buildReportPeriod(campaign);
  const threshold = report.alert_threshold ?? 80;
  const globalSem = getClimaSemaphore(report.global_score_pct, threshold);

  const indicatorRows = [
    [
      { text: "Indicador", bold: true, fillColor: "#edf3f1", color: BRAND_DARK },
      { text: "Favorabilidad", bold: true, fillColor: "#edf3f1", color: BRAND_DARK, alignment: "center" },
      { text: "Estado", bold: true, fillColor: "#edf3f1", color: BRAND_DARK, alignment: "center" },
    ],
    ...(report.indicator_averages || []).map((ind) => {
      const score = ind.score_pct ?? ind.average_pct ?? ind.score ?? 0;
      const sem = getClimaSemaphore(score, threshold);
      return [
        { text: ind.indicator || ind.name || ind.dimension || "Indicador", fontSize: 9.5 },
        { text: `${Number(score).toFixed(1)}%`, alignment: "center", bold: true, fontSize: 9.5 },
        { text: sem.label, alignment: "center", bold: true, color: sem.color, fontSize: 9 },
      ];
    }),
  ];

  const criticalItems = report.critical_indicators_by_area || report.indicator_alerts || [];
  const criticalSection =
    criticalItems.length > 0
      ? [
          { text: `Focos Rojos (< ${threshold}%)`, fontSize: 13, bold: true, color: "#dc2626", margin: [0, 14, 0, 6] },
          {
            ul: criticalItems.slice(0, 20).map((item) => {
              const areaTxt = item.area ? `[${item.area}] ` : "";
              const nameTxt = item.indicator || item.name || item.dimension || "Indicador";
              const scoreTxt = item.score_pct ?? item.score ?? 0;
              const sampleTxt = item.low_sample || (item.n !== undefined && item.n < 3) ? " (Muestra reducida n<3)" : "";
              return `${areaTxt}${nameTxt}: ${Number(scoreTxt).toFixed(1)}%${sampleTxt}`;
            }),
            fontSize: 9.5,
            margin: [0, 0, 0, 10],
          },
        ]
      : [
          {
            text: `No se detectaron indicadores por debajo del umbral de alerta (${threshold}%).`,
            fontSize: 9.5,
            color: BRAND_PRIMARY,
            margin: [0, 10, 0, 10],
          },
        ];

  const commentsSection = [];
  if (aiSummary?.summary) {
    commentsSection.push(
      { text: "Resumen Ejecutivo de Comentarios", fontSize: 13, bold: true, color: BRAND_DARK, margin: [0, 12, 0, 4] },
      { text: aiSummary.summary, fontSize: 9.5, color: "#1e293b", margin: [0, 0, 0, 8] }
    );
  }
  const openAnswers = report.open_answers || [];
  if (openAnswers.length > 0) {
    commentsSection.push({ text: "Muestra de Comentarios Abiertos", fontSize: 12, bold: true, color: BRAND_DARK, margin: [0, 8, 0, 4] });
    openAnswers.slice(0, 4).forEach((group) => {
      const qTitle = group.question || group.question_text || "Comentarios";
      const answers = (group.answers || []).slice(0, 5);
      if (answers.length > 0) {
        commentsSection.push({ text: qTitle, bold: true, fontSize: 9.5, margin: [0, 4, 0, 2] });
        commentsSection.push({
          ul: answers.map((a) => (typeof a === "string" ? a : a.text || a.value || "")),
          fontSize: 9,
          color: BRAND_MUTED,
        });
      }
    });
  }

  const docDefinition = {
    pageSize: "LETTER",
    pageMargins: [40, 40, 40, 45],
    content: [
      ...buildHeaderBlock(
        "Reporte Ejecutivo de Clima Laboral",
        campaign.title || "Evaluación de Clima Organizacional",
        organization,
        periodInfo
      ),
      {
        columns: [
          {
            width: "*",
            stack: [
              { text: "FAVORABILIDAD GLOBAL", fontSize: 8.5, bold: true, color: BRAND_MUTED },
              { text: `${Number(report.global_score_pct ?? 0).toFixed(1)}%`, fontSize: 22, bold: true, color: globalSem.color },
              { text: globalSem.label, fontSize: 9, bold: true, color: globalSem.color },
            ],
          },
          {
            width: "*",
            stack: [
              { text: "RESPUESTAS RECIBIDAS", fontSize: 8.5, bold: true, color: BRAND_MUTED },
              { text: String(report.total_responses ?? 0), fontSize: 22, bold: true, color: BRAND_DARK },
              { text: "Participantes válidos", fontSize: 9, color: BRAND_MUTED },
            ],
          },
          {
            width: "*",
            stack: [
              { text: "ALERTAS ACTIVAS", fontSize: 8.5, bold: true, color: BRAND_MUTED },
              { text: String((report.indicator_alerts || []).length), fontSize: 22, bold: true, color: "#dc2626" },
              { text: `Umbral de alerta: <${threshold}%`, fontSize: 9, color: BRAND_MUTED },
            ],
          },
        ],
        margin: [0, 0, 0, 14],
      },
      { text: "Resultados por Indicador", fontSize: 13, bold: true, color: BRAND_DARK, margin: [0, 6, 0, 6] },
      {
        table: {
          headerRows: 1,
          widths: ["*", 90, 120],
          body: indicatorRows,
        },
        layout: "lightHorizontalLines",
      },
      ...criticalSection,
      ...commentsSection,
    ],
    footer: (currentPage, pageCount) => ({
      text: `${organization?.name || "Estrella Guía I.A.P."} · Reporte confidencial · Página ${currentPage} de ${pageCount}`,
      alignment: "center",
      fontSize: 8,
      color: BRAND_MUTED,
      margin: [0, 10, 0, 0],
    }),
  };

  const safeTitle = (campaign.title || "clima-laboral").replace(/[^a-zA-Z0-9-_]+/g, "_");
  pdfMake.createPdf(docDefinition).download(`Reporte_Clima_${safeTitle}.pdf`);
}

/**
 * Generates and downloads an executive 180°/360° PDF report (individual or team).
 */
export function generate360PdfReport(report, organization = null, aiSummary = null) {
  if (!report) return;
  const campaign = report.campaign || {};
  const periodInfo = buildReportPeriod(campaign);
  const target = report.selected_target;
  const subtitle = target
    ? `Evaluado: ${target.name || target.user_name} (${target.position || target.area || "Colaborador"})`
    : `Consolidado de Equipo · ${campaign.title || "Evaluación 180°/360°"}`;

  const compRows = [
    [
      { text: "Competencia", bold: true, fillColor: "#edf3f1", color: BRAND_DARK },
      { text: "Auto", bold: true, fillColor: "#edf3f1", alignment: "center" },
      { text: "Externo", bold: true, fillColor: "#edf3f1", alignment: "center" },
      { text: "Global", bold: true, fillColor: "#edf3f1", alignment: "center" },
      { text: "Clasificación", bold: true, fillColor: "#edf3f1", alignment: "center" },
    ],
    ...(report.competency_scores || []).map((c) => {
      const globalVal = c.overall_avg ?? c.global_avg ?? c.external_avg ?? c.average ?? 0;
      const cls = get360Classification(globalVal);
      const autoVal = c.auto_avg ?? c.by_role?.auto;
      const extVal = c.external_avg;
      return [
        { text: c.competency || c.dimension || c.name || "Competencia", fontSize: 9 },
        { text: autoVal != null ? Number(autoVal).toFixed(2) : "—", alignment: "center", fontSize: 9 },
        { text: extVal != null ? Number(extVal).toFixed(2) : "—", alignment: "center", fontSize: 9 },
        { text: Number(globalVal).toFixed(2), alignment: "center", bold: true, fontSize: 9 },
        { text: cls.label, alignment: "center", bold: true, color: cls.color, fontSize: 8.5 },
      ];
    }),
  ];

  const gapItems = (report.gap_analysis || []).filter((g) => Math.abs(Number(g.gap ?? 0)) >= 0.5);
  const gapSection =
    gapItems.length > 0
      ? [
          { text: "Brechas Relevantes (Autoevaluación vs. Evaluadores Externos)", fontSize: 13, bold: true, color: BRAND_DARK, margin: [0, 14, 0, 6] },
          {
            ul: gapItems.map((g) => {
              const cls = getGapClassification(g.gap);
              const sign = Number(g.gap) > 0 ? "+" : "";
              return `${g.competency || g.dimension}: ${cls.label} (${sign}${Number(g.gap).toFixed(2)} pts · Auto ${Number(g.auto_avg ?? 0).toFixed(2)} vs Externo ${Number(g.external_avg ?? 0).toFixed(2)})`;
            }),
            fontSize: 9.5,
          },
        ]
      : [];

  const commentsSection = [];
  if (aiSummary?.summary) {
    commentsSection.push(
      { text: "Resumen Ejecutivo Cualitativo", fontSize: 13, bold: true, color: BRAND_DARK, margin: [0, 12, 0, 4] },
      { text: aiSummary.summary, fontSize: 9.5, color: "#1e293b", margin: [0, 0, 0, 8] }
    );
  }
  const grouped = report.comments_grouped || {};
  const commentEntries = Array.isArray(grouped)
    ? grouped
    : Object.entries(grouped).map(([role, items]) => ({ role, items }));

  if (commentEntries.length > 0) {
    commentsSection.push({ text: "Comentarios Cualitativos Agrupados", fontSize: 12, bold: true, color: BRAND_DARK, margin: [0, 10, 0, 4] });
    commentEntries.forEach((entry) => {
      const list = entry.items || entry.comments || [];
      if (list.length === 0) return;
      const roleTitle = ROLE_LABELS[entry.role] || entry.role || "Comentarios";
      commentsSection.push({ text: roleTitle, bold: true, fontSize: 9.5, margin: [0, 4, 0, 2] });
      commentsSection.push({
        ul: list.slice(0, 8).map((c) => (typeof c === "string" ? c : c.text || c.comment || JSON.stringify(c))),
        fontSize: 9,
        color: BRAND_MUTED,
      });
    });
  }

  const globalCls = get360Classification(report.global_average);

  const docDefinition = {
    pageSize: "LETTER",
    pageMargins: [40, 40, 40, 45],
    content: [
      ...buildHeaderBlock(
        "Reporte de Evaluación 180° / 360°",
        subtitle,
        organization,
        periodInfo
      ),
      {
        columns: [
          {
            width: "*",
            stack: [
              { text: "PROMEDIO GLOBAL", fontSize: 8.5, bold: true, color: BRAND_MUTED },
              { text: `${Number(report.global_average ?? 0).toFixed(2)} / 5.00`, fontSize: 20, bold: true, color: globalCls.color },
              { text: globalCls.label, fontSize: 9, bold: true, color: globalCls.color },
            ],
          },
          {
            width: "*",
            stack: [
              { text: "EVALUACIONES RECIBIDAS", fontSize: 8.5, bold: true, color: BRAND_MUTED },
              { text: String(report.total_responses ?? 0), fontSize: 20, bold: true, color: BRAND_DARK },
              {
                text: Object.entries(report.role_counts || {})
                  .map(([r, n]) => `${ROLE_LABELS[r] || r}: ${n}`)
                  .join(" · ") || "Sin desglose",
                fontSize: 8.5,
                color: BRAND_MUTED,
              },
            ],
          },
        ],
        margin: [0, 0, 0, 14],
      },
      { text: "Tabla de Competencias", fontSize: 13, bold: true, color: BRAND_DARK, margin: [0, 4, 0, 6] },
      {
        table: {
          headerRows: 1,
          widths: ["*", 48, 55, 48, 88],
          body: compRows,
        },
        layout: "lightHorizontalLines",
      },
      ...gapSection,
      ...commentsSection,
    ],
    footer: (currentPage, pageCount) => ({
      text: `${organization?.name || "Estrella Guía I.A.P."} · Evaluación 180°/360° · Página ${currentPage} de ${pageCount}`,
      alignment: "center",
      fontSize: 8,
      color: BRAND_MUTED,
      margin: [0, 10, 0, 0],
    }),
  };

  const targetName = target ? (target.name || target.user_name || "individual") : "equipo";
  const safeName = targetName.replace(/[^a-zA-Z0-9-_]+/g, "_");
  pdfMake.createPdf(docDefinition).download(`Reporte_360_${safeName}.pdf`);
}
