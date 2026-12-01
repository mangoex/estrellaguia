# Product Requirements Document (PRD)

## Objetivos
- **OBJ-001:** Control de acceso, catálogo de cuentas y jerarquía jefe-equipo (`admin`, `evaluador`).
- **OBJ-002:** Constructor de encuestas por categoría (`CLIMA_LABORAL`, `EVAL_180`, `EVAL_360`, `PERSONALIZADA`) con precarga real de Estrella Guía y asistente de prompt.
- **OBJ-003:** Campañas con vigencia inclusiva, ligas públicas y códigos QR (liga general en Clima; liga individual por evaluado en 180°/360°).
- **OBJ-004:** Reportes interactivos (Radar, Mapa de calor, Barras con semáforo, Brechas 360°, Comparativo histórico), importación Excel/CSV y exportación Excel/PDF.

## Requisitos Funcionales
- **PRD-FR-001:** Login JWT, gestión de usuarios (`admin`, `evaluador`, `area`, `position`, `manager_id`, `is_active`) y configuración institucional (`OrganizationConfig`).
- **PRD-FR-002:** Aislamiento RBAC para `evaluador`: solo ve su propio reporte 180°/360°, los de sus subordinados (`manager_id == current_user.id`) y Clima Laboral filtrado a su `area`.
- **PRD-FR-003:** Seed automático de Clima Laboral EG (8 indicadores, 32 reactivos + preguntas de área y abiertas) y Banco 180°/360° EG (26 competencias × 3 reactivos = 78 reactivos con 1ra y 3ra persona).
- **PRD-FR-004:** Escalas y umbrales por categoría: Clima (`% favorabilidad`, alerta `< 80%`); 180°/360° (escala `1–5`, `≥ 4.0` Fortaleza, `3.50–3.99` En desarrollo, `< 3.50` Necesidad).
- **PRD-FR-005:** Motor de `intent_prompt` determinista + integración opcional Gemini API (`GEMINI_API_KEY`).
- **PRD-FR-006:** Generación de liga/QR general (Clima/Personalizada) y `EvaluationTarget` con liga/QR único por evaluado (180°/360°).
- **PRD-FR-007:** Vigencia inclusiva de `fecha_fin` y `is_active` evaluada en GET y POST públicos.
- **PRD-FR-008:** Formulario público adaptativo que muestra 1ra persona en `Autoevaluación` y 3ra persona en `Jefe inmediato`, `Par`, `Colaborador`.
- **PRD-FR-009:** Estadísticas Clima Laboral (KPI global, ranking indicadores, alertas `< 80%`, matriz Área × Indicador, acordeón de reactivos, menciones de área, satisfacción, abiertas, muestra reducida `n < 3`).
- **PRD-FR-010:** Estadísticas 180°/360° (individual y equipo, Radar por rol, Gap Analysis con *Punto ciego* / *Fortaleza oculta*, Heatmap Competencia × Rol, tabla Fortaleza/Necesidad, comentarios agrupados).
- **PRD-FR-011:** Comparativo entre dos campañas compatibles y filtros dinámicos.
- **PRD-FR-012:** Importación histórica `.xlsx`/`.csv`, exportación `.xlsx` y PDF ejecutivo (`pdfmake`).

## Requisitos No Funcionales
- **PRD-NFR-001:** Contraseñas `bcrypt`, JWT firmado y validación RBAC en backend.
- **PRD-NFR-002:** Anonimato de pares/colaboradores en reporte propio 180°/360°.
- **PRD-NFR-003:** Fechas calendario sin desfase UTC.
- **PRD-NFR-004:** UI responsiva mobile-first para formulario público.
- **PRD-NFR-005:** Operación completa sin `GEMINI_API_KEY`.
- **PRD-NFR-006:** Suite automatizada `pytest` + `node --test` + build gate.
