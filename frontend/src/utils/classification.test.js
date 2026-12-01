import test from "node:test";
import assert from "node:assert/strict";
import {
  getClimaSemaphore,
  get360Classification,
  getGapClassification,
  getQuestionTextForRole,
} from "./classification.js";

test("getClimaSemaphore classifies alert (<80), good (80-89), and optimal (>=90)", () => {
  assert.equal(getClimaSemaphore(79.9).level, "alert");
  assert.equal(getClimaSemaphore(80).level, "good");
  assert.equal(getClimaSemaphore(89.9).level, "good");
  assert.equal(getClimaSemaphore(90).level, "optimal");
  assert.equal(getClimaSemaphore(100).level, "optimal");
  assert.equal(getClimaSemaphore(null).level, "na");
});

test("get360Classification classifies Fortaleza, En desarrollo, and Necesidad", () => {
  assert.equal(get360Classification(4.5).label, "Fortaleza");
  assert.equal(get360Classification(4.0).label, "Fortaleza");
  assert.equal(get360Classification(3.99).label, "En desarrollo");
  assert.equal(get360Classification(3.5).label, "En desarrollo");
  assert.equal(get360Classification(3.49).label, "Necesidad");
  assert.equal(get360Classification(1.0).label, "Necesidad");
});

test("getGapClassification identifies Punto ciego, Fortaleza oculta, and Alineado", () => {
  assert.equal(getGapClassification(0.5).label, "Punto ciego");
  assert.equal(getGapClassification(1.2).label, "Punto ciego");
  assert.equal(getGapClassification(-0.5).label, "Fortaleza oculta");
  assert.equal(getGapClassification(-0.9).label, "Fortaleza oculta");
  assert.equal(getGapClassification(0.2).label, "Alineado");
  assert.equal(getGapClassification(-0.49).label, "Alineado");
});

test("getQuestionTextForRole selects 1st person for auto and 3rd person for external roles", () => {
  const q = {
    text_first_person: "Escucho activamente a mi equipo.",
    text_third_person: "Escucha activamente a su equipo.",
  };
  assert.equal(getQuestionTextForRole(q, "auto"), "Escucho activamente a mi equipo.");
  assert.equal(getQuestionTextForRole(q, "jefe"), "Escucha activamente a su equipo.");
  assert.equal(getQuestionTextForRole(q, "par"), "Escucha activamente a su equipo.");
  assert.equal(getQuestionTextForRole(q, "colaborador"), "Escucha activamente a su equipo.");
});
