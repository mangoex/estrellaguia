/**
 * Clima Laboral semaphore classification:
 * < 80%  -> alert (Foco Rojo)
 * 80-89% -> good  (Satisfactorio)
 * >= 90% -> optimal (Óptimo)
 */
export function getClimaSemaphore(scorePct, threshold = 80) {
  if (scorePct === null || scorePct === undefined || Number.isNaN(Number(scorePct))) {
    return {
      level: "na",
      label: "Sin datos",
      badgeClass: "badge-neutral",
      color: "#94a3b8",
      bgColor: "#f1f5f9",
    };
  }
  const value = Number(scorePct);
  if (value < threshold) {
    return {
      level: "alert",
      label: "Alerta (<80%)",
      badgeClass: "badge-danger",
      color: "#dc2626",
      bgColor: "#fee2e2",
    };
  }
  if (value < 90) {
    return {
      level: "good",
      label: "Bueno (80-89%)",
      badgeClass: "badge-warning",
      color: "#d97706",
      bgColor: "#fef3c7",
    };
  }
  return {
    level: "optimal",
    label: "Óptimo (≥90%)",
    badgeClass: "badge-success",
    color: "#008B6B",
    bgColor: "#d1fae5",
  };
}

/**
 * 180°/360° competency classification (1–5 scale):
 * >= 4.0       -> Fortaleza
 * 3.5 - 3.99   -> En desarrollo
 * < 3.5        -> Necesidad
 */
export function get360Classification(score) {
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return {
      level: "na",
      label: "Sin datos",
      badgeClass: "badge-neutral",
      color: "#94a3b8",
      bgColor: "#f1f5f9",
    };
  }
  const value = Number(score);
  if (value >= 4.0) {
    return {
      level: "fortaleza",
      label: "Fortaleza",
      badgeClass: "badge-success",
      color: "#008B6B",
      bgColor: "#d1fae5",
    };
  }
  if (value >= 3.5) {
    return {
      level: "desarrollo",
      label: "En desarrollo",
      badgeClass: "badge-warning",
      color: "#d97706",
      bgColor: "#fef3c7",
    };
  }
  return {
    level: "necesidad",
    label: "Necesidad",
    badgeClass: "badge-danger",
    color: "#dc2626",
    bgColor: "#fee2e2",
  };
}

/**
 * Gap classification (auto_score - external_score):
 * >= 0.5   -> Punto ciego (sobrevaloración propia)
 * <= -0.5  -> Fortaleza oculta (subvaloración propia)
 * else     -> Alineado
 */
export function getGapClassification(gap) {
  if (gap === null || gap === undefined || Number.isNaN(Number(gap))) {
    return {
      type: "na",
      label: "Sin brecha",
      badgeClass: "badge-neutral",
      color: "#94a3b8",
    };
  }
  const value = Number(gap);
  if (value >= 0.5) {
    return {
      type: "punto_ciego",
      label: "Punto ciego",
      badgeClass: "badge-danger",
      color: "#dc2626",
    };
  }
  if (value <= -0.5) {
    return {
      type: "fortaleza_oculta",
      label: "Fortaleza oculta",
      badgeClass: "badge-info",
      color: "#0284c7",
    };
  }
  return {
    type: "alineado",
    label: "Alineado",
    badgeClass: "badge-success",
    color: "#008B6B",
  };
}

/**
 * Returns first-person text when evaluatorRole === "auto",
 * otherwise returns third-person text (with graceful fallbacks).
 */
export function getQuestionTextForRole(question, evaluatorRole) {
  if (!question) return "";
  if (evaluatorRole === "auto") {
    return question.text_first_person || question.text || question.text_third_person || "";
  }
  return question.text_third_person || question.text || question.text_first_person || "";
}

export const ROLE_LABELS = {
  auto: "Autoevaluación",
  jefe: "Jefe inmediato",
  par: "Pares",
  colaborador: "Colaboradores",
};
