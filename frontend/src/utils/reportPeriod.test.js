import test from "node:test";
import assert from "node:assert/strict";
import { parseCalendarDate, formatDateEsMx, buildReportPeriod } from "./reportPeriod.js";

test("parseCalendarDate preserves YYYY-MM-DD without timezone shift", () => {
  const date = parseCalendarDate("2026-05-01");
  assert.equal(date.getFullYear(), 2026);
  assert.equal(date.getMonth(), 4);
  assert.equal(date.getDate(), 1);
});

test("formatDateEsMx formats calendar dates without shifting day", () => {
  const formatted = formatDateEsMx("2026-01-15");
  assert.match(formatted, /15/);
  assert.match(formatted, /2026/);
  assert.equal(formatDateEsMx(null), "Sin fecha");
});

test("buildReportPeriod returns 'Fecha programada de cierre' for active open campaign", () => {
  const result = buildReportPeriod(
    {
      start_date: "2026-05-01",
      end_date: "2026-05-31",
      is_active: true,
    },
    "2026-05-15"
  );
  assert.equal(result.isOpen, true);
  assert.equal(result.closeLabel, "Fecha programada de cierre");
  assert.match(result.periodText, /2026/);
});

test("buildReportPeriod returns 'Fecha de cierre del levantamiento' for closed or past campaign", () => {
  const closedByFlag = buildReportPeriod(
    {
      start_date: "2026-05-01",
      end_date: "2026-05-31",
      is_active: false,
    },
    "2026-05-15"
  );
  assert.equal(closedByFlag.isOpen, false);
  assert.equal(closedByFlag.closeLabel, "Fecha de cierre del levantamiento");

  const closedByDate = buildReportPeriod(
    {
      start_date: "2026-05-01",
      end_date: "2026-05-31",
      is_active: true,
    },
    "2026-06-01"
  );
  assert.equal(closedByDate.isOpen, false);
  assert.equal(closedByDate.closeLabel, "Fecha de cierre del levantamiento");
});

test("buildReportPeriod treats end_date inclusively on the closing day", () => {
  const onClosingDay = buildReportPeriod(
    {
      start_date: "2026-05-01",
      end_date: "2026-05-31",
      is_active: true,
    },
    "2026-05-31"
  );
  assert.equal(onClosingDay.isOpen, true);
  assert.equal(onClosingDay.closeLabel, "Fecha programada de cierre");
});
