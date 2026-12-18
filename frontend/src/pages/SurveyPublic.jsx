import React, { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, ChevronLeft, ChevronRight, Lock, Send } from "lucide-react";
import api from "../utils/api";
import ThemeToggle from "../components/ThemeToggle";
import { getQuestionTextForRole, ROLE_LABELS } from "../utils/classification";

const QUESTIONS_PER_PAGE = 8;

export default function SurveyPublic() {
  const { linkHash } = useParams();
  const [survey, setSurvey] = useState(null);
  const [loading, setLoading] = useState(true);
  const [closedMessage, setClosedMessage] = useState("");
  const [error, setError] = useState("");

  // Step 0 = intro/context, Step 1..N = question pages, Step "done" = success
  const [step, setStep] = useState(0);
  const [area, setArea] = useState("");
  const [position, setPosition] = useState("");
  const [evaluatorRole, setEvaluatorRole] = useState("");
  const [answers, setAnswers] = useState({});
  const [comments, setComments] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const loadSurvey = async () => {
      setLoading(true);
      setClosedMessage("");
      setError("");
      try {
        const res = await api.get(`/api/public/survey/${linkHash}`);
        setSurvey(res.data);
        const roles = res.data?.allowed_roles || [];
        if (res.data?.locked_role) {
          setEvaluatorRole(res.data.locked_role);
        } else if (roles.length === 1) {
          setEvaluatorRole(roles[0]);
        }
      } catch (err) {
        const status = err.response?.status;
        if (status === 403 || status === 409 || status === 410 || status === 404) {
          setClosedMessage(
            err.response?.data?.detail ||
              "Esta encuesta no está disponible o su periodo de aplicación ha concluido."
          );
        } else {
          setError("No se pudo cargar la encuesta. Intenta de nuevo más tarde.");
        }
      } finally {
        setLoading(false);
      }
    };
    loadSurvey();
  }, [linkHash]);

  const is360 = useMemo(() => {
    const cat = survey?.category;
    return survey?.mode === "360" || cat === "EVAL_180" || cat === "EVAL_360" || Boolean(survey?.target);
  }, [survey]);

  const questions = useMemo(() => survey?.questions || [], [survey]);
  const totalPages = Math.max(1, Math.ceil(questions.length / QUESTIONS_PER_PAGE));

  const currentPageQuestions = useMemo(() => {
    if (step < 1) return [];
    const start = (step - 1) * QUESTIONS_PER_PAGE;
    return questions.slice(start, start + QUESTIONS_PER_PAGE);
  }, [questions, step]);

  const scaleOptions = useMemo(() => {
    const cfg = survey?.scale_config || {};
    const min = cfg.min ?? 1;
    const max = cfg.max ?? 5;
    const labels = cfg.labels || [];
    const opts = [];
    for (let v = min; v <= max; v++) {
      opts.push({ value: v, label: labels[v - min] || String(v) });
    }
    return opts;
  }, [survey]);

  const handleStart = (e) => {
    e.preventDefault();
    setError("");
    if (is360 && !evaluatorRole) {
      setError("Por favor selecciona tu relación con la persona evaluada.");
      return;
    }
    setStep(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAnswer = (qKey, value) => {
    setAnswers((prev) => ({ ...prev, [qKey]: value }));
  };

  const validateCurrentPage = () => {
    for (const q of currentPageQuestions) {
      const key = String(q.id ?? q.code ?? q.order);
      if (q.required !== false && q.question_type !== "open" && (answers[key] === undefined || answers[key] === "")) {
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateCurrentPage()) {
      setError("Por favor responde todos los reactivos de esta página antes de continuar.");
      return;
    }
    setError("");
    setStep((s) => Math.min(totalPages, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async () => {
    if (!validateCurrentPage()) {
      setError("Por favor responde todos los reactivos obligatorios antes de enviar.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      await api.post(`/api/public/survey/${linkHash}`, {
        area: area || null,
        position: position || null,
        evaluator_role: is360 ? evaluatorRole : null,
        answers,
        comments: comments.trim() || null,
      });
      setSubmitted(true);
    } catch (err) {
      setError(err.response?.data?.detail || "No se pudo registrar tu respuesta.");
    } finally {
      setSubmitting(false);
    }
  };

  const org = survey?.organization || {};
  const orgAreas = org.areas || [];

  return (
    <div className="public-survey-shell">
      <div className="public-survey-container">
        {/* Org Header */}
        <div className="glass-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {org.logo_url ? (
              <img
                src={org.logo_url}
                alt={org.name}
                style={{ width: 42, height: 42, borderRadius: 10, objectFit: "cover" }}
              />
            ) : (
              <div className="sidebar-logo-mark">EG</div>
            )}
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: "var(--text-primary)" }}>
                {org.name || "Estrella Guía I.A.P."}
              </div>
              <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                {survey?.title || "Encuesta Institucional"}
              </div>
            </div>
          </div>
          <ThemeToggle />
        </div>

        {loading ? (
          <div className="glass-card empty-state">Cargando cuestionario…</div>
        ) : closedMessage ? (
          <div className="glass-card empty-state" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <Lock size={36} color="var(--text-muted)" />
            <h2 style={{ fontSize: 18 }}>Encuesta cerrada</h2>
            <p style={{ maxWidth: 420 }}>{closedMessage}</p>
          </div>
        ) : submitted ? (
          <div className="glass-card empty-state" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <CheckCircle2 size={46} color="var(--color-primary)" />
            <h2 style={{ fontSize: 22, fontWeight: 800, color: "var(--text-primary)" }}>
              ¡Gracias por tu participación!
            </h2>
            <p style={{ maxWidth: 440, color: "var(--text-secondary)" }}>
              Tus respuestas han sido registradas de forma confidencial. Ya puedes cerrar esta ventana.
            </p>
          </div>
        ) : (
          <>
            {error && <div className="alert-banner alert-banner--error">{error}</div>}

            {step === 0 ? (
              <form onSubmit={handleStart} className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                <div>
                  <h1 style={{ fontSize: 20, fontWeight: 800 }}>{survey.title}</h1>
                  <p style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>
                    Tus respuestas son confidenciales y nos ayudan a fortalecer el desarrollo del equipo.
                  </p>
                </div>

                {is360 ? (
                  <>
                    {survey.target && (
                      <div
                        style={{
                          padding: 14,
                          borderRadius: 10,
                          background: "color-mix(in srgb, var(--color-primary) 8%, transparent)",
                          border: "1px solid color-mix(in srgb, var(--color-primary) 24%, transparent)",
                        }}
                      >
                        <div style={{ fontSize: 11, textTransform: "uppercase", fontWeight: 700, color: "var(--color-primary)" }}>
                          Persona evaluada
                        </div>
                        <div style={{ fontSize: 17, fontWeight: 700, marginTop: 2 }}>
                          {survey.target.evaluated_name || survey.target.name || survey.target.user_name}
                        </div>
                        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
                          {[
                            survey.target.evaluated_position || survey.target.position,
                            survey.target.evaluated_area || survey.target.area,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </div>
                    )}

                    {survey.locked_role ? (
                      <div
                        style={{
                          padding: 12,
                          borderRadius: 10,
                          background: "var(--bg-secondary)",
                          border: "1px solid var(--border-subtle)",
                          fontSize: 13,
                        }}
                      >
                        {survey.assignment?.evaluator_name && (
                          <div style={{ marginBottom: 4 }}>
                            <strong>Evaluador:</strong> {survey.assignment.evaluator_name}
                          </div>
                        )}
                        <div>
                          <strong>Rol asignado:</strong>{" "}
                          <span className="badge badge-info">
                            {ROLE_LABELS[survey.locked_role] || survey.locked_role}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="field-label">¿Cuál es tu rol en esta evaluación?</label>
                        <div className="scale-options-grid">
                          {(survey.allowed_roles || ["auto", "jefe", "par", "colaborador"]).map((role) => (
                            <button
                              key={role}
                              type="button"
                              className={`scale-option-btn ${evaluatorRole === role ? "scale-option-btn--selected" : ""}`}
                              onClick={() => setEvaluatorRole(role)}
                            >
                              {ROLE_LABELS[role] || role}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                    <div>
                      <label className="field-label">Tu Área / Departamento</label>
                      {orgAreas.length > 0 ? (
                        <select value={area} onChange={(e) => setArea(e.target.value)} required>
                          <option value="">Selecciona tu área…</option>
                          {orgAreas.map((a) => (
                            <option key={a} value={a}>{a}</option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          required
                          value={area}
                          onChange={(e) => setArea(e.target.value)}
                          placeholder="Ej. Terapia, Administración"
                        />
                      )}
                    </div>
                    <div>
                      <label className="field-label">Puesto (opcional)</label>
                      <input
                        type="text"
                        value={position}
                        onChange={(e) => setPosition(e.target.value)}
                        placeholder="Ej. Especialista, Coordinador"
                      />
                    </div>
                  </div>
                )}

                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <button type="submit" className="btn btn-primary">
                    <span>Comenzar encuesta</span>
                    <ChevronRight size={16} />
                  </button>
                </div>
              </form>
            ) : (
              <div className="glass-card" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {/* Progress Bar */}
                <div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--text-secondary)", marginBottom: 6 }}>
                    <span>
                      Página {step} de {totalPages}
                      {is360 && evaluatorRole ? ` · ${ROLE_LABELS[evaluatorRole] || evaluatorRole}` : ""}
                    </span>
                    <span>{Math.round((step / totalPages) * 100)}%</span>
                  </div>
                  <div style={{ height: 7, borderRadius: 99, background: "var(--bg-secondary)", overflow: "hidden" }}>
                    <div
                      style={{
                        width: `${(step / totalPages) * 100}%`,
                        height: "100%",
                        background: "var(--color-primary)",
                        transition: "width 0.25s ease",
                      }}
                    />
                  </div>
                </div>

                {/* Questions */}
                {currentPageQuestions.map((q, idx) => {
                  const qKey = String(q.id ?? q.code ?? q.order ?? idx);
                  const displayText = is360
                    ? getQuestionTextForRole(q, evaluatorRole)
                    : q.text_first_person || q.text || q.text_third_person || "";

                  return (
                    <div
                      key={qKey}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        background: "var(--bg-secondary)",
                        border: "1px solid var(--border-color)",
                      }}
                    >
                      {q.dimension && (
                        <div style={{ fontSize: 11, fontWeight: 700, color: "var(--color-primary)", marginBottom: 4 }}>
                          {q.dimension}
                        </div>
                      )}
                      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text-primary)" }}>
                        {(step - 1) * QUESTIONS_PER_PAGE + idx + 1}. {displayText}
                      </div>

                      {q.question_type === "open" ? (
                        <textarea
                          rows={3}
                          style={{ marginTop: 10 }}
                          value={answers[qKey] || ""}
                          onChange={(e) => handleAnswer(qKey, e.target.value)}
                          placeholder="Escribe tu comentario aquí…"
                        />
                      ) : q.question_type === "area_select" ? (
                        <select
                          style={{ marginTop: 10 }}
                          value={answers[qKey] || ""}
                          onChange={(e) => handleAnswer(qKey, e.target.value)}
                        >
                          <option value="">Selecciona un área…</option>
                          {orgAreas.map((a) => (
                            <option key={a} value={a}>{a}</option>
                          ))}
                        </select>
                      ) : (
                        <div className="scale-options-grid">
                          {scaleOptions.map((opt) => {
                            const selected = answers[qKey] === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                className={`scale-option-btn ${selected ? "scale-option-btn--selected" : ""}`}
                                onClick={() => handleAnswer(qKey, opt.value)}
                              >
                                <div style={{ fontSize: 15, fontWeight: 800 }}>{opt.value}</div>
                                <div style={{ fontSize: 11, opacity: 0.9 }}>{opt.label}</div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Qualitative Comment Box on Final Page */}
                {step === totalPages && (
                  <div
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      background: "var(--bg-secondary)",
                      border: "1px solid var(--border-color)",
                    }}
                  >
                    <label className="field-label">
                      Comentarios adicionales o sugerencias (opcional)
                    </label>
                    <textarea
                      rows={3}
                      value={comments}
                      onChange={(e) => setComments(e.target.value)}
                      placeholder="Comparte fortalezas, sugerencias o áreas de mejora…"
                    />
                  </div>
                )}

                {/* Navigation */}
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setError("");
                      setStep((s) => Math.max(0, s - 1));
                    }}
                  >
                    <ChevronLeft size={16} />
                    <span>Anterior</span>
                  </button>

                  {step < totalPages ? (
                    <button type="button" className="btn btn-primary" onClick={handleNext}>
                      <span>Siguiente</span>
                      <ChevronRight size={16} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={handleSubmit}
                      disabled={submitting}
                    >
                      <Send size={15} />
                      <span>{submitting ? "Enviando…" : "Enviar encuesta"}</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
