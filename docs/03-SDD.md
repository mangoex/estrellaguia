# Software Design Document (SDD)

## Arquitectura
Frontend SPA (React 19 + Vite + Recharts + `qrcode.react` + `pdfmake`) → Backend REST API (FastAPI + SQLAlchemy 2 + SQLite/PostgreSQL).
El directorio `backend/` es autocontenido (`from app...`) para despliegue directo como **Vercel Service** (`entrypoint: app.main:app`) y en **Docker**.

## Componentes
- **SDD-CMP-001:** `app/core/auth.py` y `app/api/endpoints/users.py` — JWT, bcrypt, `require_admin`, `get_visible_user_ids`.
- **SDD-CMP-002:** `app/db/models.py` y `app/db/seed.py` — `OrganizationConfig`, `User`, `SurveyTemplate`, `SurveyCampaign`, `EvaluationTarget`, `SurveyResponse` + precarga Estrella Guía.
- **SDD-CMP-003:** `app/core/campaign_policy.py` — Política de vigencia inclusiva `is_campaign_open(campaign, target, today)`.
- **SDD-CMP-004:** `app/core/scoring_clima.py` — Motor de favorabilidad %, umbrales `< 80%`, matriz Área × Indicador, focos rojos.
- **SDD-CMP-005:** `app/core/scoring_360.py` — Promedios por rol, `external_avg`, brechas (`gap`), clasificación *Fortaleza / En desarrollo / Necesidad*.
- **SDD-CMP-006:** `app/core/prompt_engine.py` — Configuración determinista + cliente opcional Gemini API.
- **SDD-CMP-007:** `app/core/excel_io.py` — Importador histórico `.xlsx`/`.csv` y exportador `.xlsx`.
- **SDD-CMP-008:** `frontend/src/pages/SurveyPublic.jsx` y `QrModal.jsx` — Llenado público 1ra/3ra persona y QR descargable.
- **SDD-CMP-009:** `DashboardClima.jsx`, `Dashboard360.jsx`, `RadarComparison.jsx`, `HeatmapMatrix.jsx`, `GapChart.jsx`.
- **SDD-CMP-010:** `frontend/src/utils/pdfGenerator.js` y `reportPeriod.js`.
