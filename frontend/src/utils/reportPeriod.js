const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Parses a YYYY-MM-DD calendar date without UTC timezone shift,
 * or parses an ISO timestamp safely.
 */
export function parseCalendarDate(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const str = String(value).trim();
  const match = DATE_ONLY_REGEX.exec(str);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day, 12, 0, 0, 0);
  }
  const parsed = new Date(str);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Formats a calendar date or ISO timestamp in es-MX locale with zero TZ shift.
 */
export function formatDateEsMx(value, options = {}) {
  const date = parseCalendarDate(value);
  if (!date) return "Sin fecha";
  const fmt = new Intl.DateTimeFormat("es-MX", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...options,
  });
  return fmt.format(date);
}

/**
 * Builds the exact period descriptor for a campaign, distinguishing between
 * an active campaign ("Fecha programada de cierre") and a closed campaign
 * ("Fecha de cierre del levantamiento").
 */
export function buildReportPeriod(campaign, referenceDate = new Date()) {
  if (!campaign) {
    return {
      periodText: "Periodo no especificado",
      closeLabel: "Fecha de cierre del levantamiento",
      closeDateText: "Sin fecha",
      isOpen: false,
    };
  }

  const startRaw = campaign.start_date || campaign.fecha_inicio || campaign.created_at;
  const endRaw = campaign.end_date || campaign.fecha_fin;

  const startFormatted = startRaw ? formatDateEsMx(startRaw) : "Inicio no registrado";
  const endFormatted = endRaw ? formatDateEsMx(endRaw) : "Sin fecha límite";

  const today = parseCalendarDate(referenceDate) || new Date();
  const todayKey = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

  let isOpen = Boolean(campaign.is_active);
  if (isOpen && endRaw) {
    const endParsed = parseCalendarDate(endRaw);
    if (endParsed) {
      const endKey = new Date(endParsed.getFullYear(), endParsed.getMonth(), endParsed.getDate()).getTime();
      if (todayKey > endKey) {
        isOpen = false;
      }
    }
  }

  const closeLabel = isOpen
    ? "Fecha programada de cierre"
    : "Fecha de cierre del levantamiento";

  const periodText = endRaw
    ? `${startFormatted} — ${endFormatted}`
    : `Desde ${startFormatted}`;

  return {
    periodText,
    closeLabel,
    closeDateText: endFormatted,
    isOpen,
  };
}
