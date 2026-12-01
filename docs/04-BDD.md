# Behavior-Driven Development (BDD / SBD)

- **BDD-SC-001:** Admin crea cuentas y asigna jerarquía `manager_id` y área.
- **BDD-SC-002:** Evaluador accede a su reporte 360° y al de su equipo (200), pero recibe 403 para externos.
- **BDD-SC-003:** Evaluador consulta Clima Laboral restringido a su propia área.
- **BDD-SC-004:** Seed inicial crea plantilla Clima Laboral EG (8 indicadores, 32 ítems) y Banco 180°/360° EG (26 competencias × 3 ítems biredacción).
- **BDD-SC-005:** Prompt sin `GEMINI_API_KEY` genera `report_config` determinista sin error.
- **BDD-SC-006:** Campaña 360° genera N `EvaluationTarget` con `link_hash` y QR único por evaluado.
- **BDD-SC-007:** Formulario público 180°/360° muestra 1ra persona en `Autoevaluación` y 3ra persona en `Jefe`/`Par`/`Colaborador`.
- **BDD-SC-008:** `fecha_fin` es inclusiva hoy (201) y bloquea al día siguiente (404).
- **BDD-SC-009:** Clima Laboral marca alertas `< 80%` y calcula matriz Área × Indicador + `low_sample` (`n < 3`).
- **BDD-SC-010:** 180°/360° calcula promedios por rol, clasificación (`≥4.0` Fortaleza, `3.5–3.99` En desarrollo, `<3.5` Necesidad) y brechas (*Punto ciego* / *Fortaleza oculta*).
- **BDD-SC-011:** Comparativo entre dos campañas muestra doble serie y deltas.
- **BDD-SC-012:** Privacidad en reporte propio 360° (agregado por rol sin revelar identidad de pares/colaboradores).
- **BDD-SC-013:** Exportación Excel y PDF con fechas calendario sin desfase TZ.
