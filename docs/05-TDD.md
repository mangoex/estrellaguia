# Test-Driven Development (TDD)

- **TDD-TC-001:** `backend/tests/test_auth_rbac.py` — Login JWT, RBAC y jerarquía jefe-equipo.
- **TDD-TC-002:** `backend/tests/test_reports_visibility.py` — Aislamiento de evaluador en 360° y Clima.
- **TDD-TC-003:** `backend/tests/test_templates_seed.py` — Integridad e idempotencia del seed Estrella Guía.
- **TDD-TC-004:** `backend/tests/test_prompt_engine.py` — Determinismo sin API key y fallback ante error de Gemini.
- **TDD-TC-005:** `backend/tests/test_campaign_policy.py` — Vigencia inclusiva hoy/ayer y desactivación.
- **TDD-TC-006:** `backend/tests/test_campaign_policy.py` — Ligas por evaluado y resolución pública 1ra/3ra persona.
- **TDD-TC-007:** `backend/tests/test_scoring_clima.py` — Favorabilidad %, umbral `< 80%`, heatmap Área × Indicador, `low_sample`.
- **TDD-TC-008:** `backend/tests/test_scoring_360.py` — Promedios por rol, `external_avg`, clasificación y brechas.
- **TDD-TC-009:** `backend/tests/test_reports_visibility.py` — Comparativo entre campañas y privacidad 360°.
- **TDD-TC-010:** `backend/tests/test_excel_io.py` — Importación histórica y exportación `.xlsx`.
- **TDD-TC-011:** `frontend/src/utils/reportPeriod.test.js` — Fechas sin desfase TZ.
- **TDD-TC-012:** `frontend/src/utils/classification.test.js` — Semáforos Clima/360° y selección 1ra/3ra persona.
- **TDD-TC-013:** Quality Gates: `pytest`, `npm run test:unit`, `npm run lint`, `npm run build`.
