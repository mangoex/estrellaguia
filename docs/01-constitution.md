# Constitución de Ingeniería

1. **Single-Tenant Clean Core:** Sin código residual multi-empresa.
2. **SBD → TDD:** Toda regla de negocio (RBAC, vigencia, cálculo Clima/360°, prompt) se valida primero con pruebas automatizadas (`pytest` y `node --test`).
3. **Resiliencia sin IA:** El sistema funciona 100% sin `GEMINI_API_KEY`.
4. **Fidelidad de Fechas:** `fecha_fin` es una fecha calendario inclusiva (`YYYY-MM-DD`) sin desfase por zona horaria.
5. **Privacidad 180°/360°:** Un evaluado nunca ve nombres individuales de pares o colaboradores en sus resultados.
6. **Portabilidad:** Desplegable tanto en **Vercel Services** (Vite + FastAPI) como en **Docker** single-container.
