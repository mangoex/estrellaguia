# Sistema de Encuestas y Evaluación — Estrella Guía I.A.P.

Plataforma institucional single-tenant para diseñar, aplicar (vía liga pública y código QR) y analizar encuestas de **Clima Laboral**, **Evaluación 180°**, **Evaluación 360°** y **Encuestas Personalizadas**.

## Características Principales
- **Control de Acceso (RBAC):** Catálogo de cuentas y jerarquía jefe-equipo con roles `admin` y `evaluador` (un evaluador consulta su propio reporte y el de su equipo/área).
- **Plantillas Precargadas de Estrella Guía:**
  - **Clima Laboral:** 8 indicadores, 32 reactivos cerrados, preguntas de selección de área, percepción general y preguntas abiertas, con alerta automática `< 80%`.
  - **Evaluación 180° / 360°:** 26 competencias × 3 reactivos (78 ítems) con **doble redacción automática** (1ra persona para autoevaluación, 3ra persona para Jefe/Pares/Colaboradores) y bloques cualitativos.
- **Ligas Públicas y Códigos QR:** Liga general + QR en Clima Laboral; **liga y QR individual por persona evaluada** en 180°/360°.
- **Asistente de Prompt (Determinista + IA Opcional):** Configura umbrales y gráficas automáticamente sin costo de API; si se define `GEMINI_API_KEY`, habilita sugerencia asistida y resumen ejecutivo de respuestas abiertas.
- **Reportes Avanzados:** Gráfica de Radar (simple, comparativa y multicapa por rol), Mapa de calor (Área × Indicador y Competencia × Rol), Barras con semáforo, Análisis de Brechas 360° (*Puntos ciegos* y *Fortalezas ocultas*), Focos Rojos, Comparativo histórico, Exportación Excel y PDF ejecutivo.

## Ejecución Local
### Backend
```bash
cd backend
uv venv
.venv\Scripts\activate
uv pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Pruebas
```bash
# Backend
cd backend && .venv\Scripts\pytest -v

# Frontend
cd frontend && npm run test:unit && npm run lint && npm run build
```

## Despliegue en Vercel (Vercel Services — Beta)
El repositorio incluye `vercel.json` configurado con **Vercel Services** (frontend Vite + backend FastAPI en un solo proyecto).
Variables de entorno recomendadas en Vercel:
- `SECRET_KEY`: cadena aleatoria segura (≥ 32 caracteres).
- `DATABASE_URL`: cadena PostgreSQL (ej. Neon desde Vercel Marketplace) para persistencia en producción. *(Sin `DATABASE_URL`, usa `/tmp/estrellaguia.db` efímero solo para pruebas rápidas).*
- `ADMIN_INIT_EMAIL` / `ADMIN_INIT_PASSWORD`: credenciales iniciales del administrador.
- `GEMINI_API_KEY` *(opcional)*: habilita IA para prompt y resumen de respuestas abiertas.

## Despliegue con Docker
```bash
docker compose up --build -d
```
