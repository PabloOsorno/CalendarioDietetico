// ============================================================
// calc.js — Cálculo de metas sugeridas (Mifflin-St Jeor) y agua.
// Son solo sugerencias; el usuario siempre puede ajustar manualmente.
// ============================================================

const ACTIVITY_FACTORS = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9
};

const ACTIVITY_LABELS = {
  sedentary: "Sedentario",
  light: "Ligero",
  moderate: "Moderado",
  active: "Activo",
  very_active: "Muy activo"
};

/**
 * Devuelve { bmr, tdee, calorieGoal, waterGoalMl, warning } o null si faltan datos.
 */
function calcSuggestedGoals(profile) {
  const { weightKg, heightCm, age, sex, activity } = profile;
  if (!weightKg || !heightCm) return null;

  let waterGoalMl = Math.round((weightKg * 35) / 50) * 50; // ~35ml/kg, redondeado a 50ml

  if (!age || !sex) {
    return {
      bmr: null,
      tdee: null,
      calorieGoal: null,
      waterGoalMl,
      warning: "Agrega edad y sexo para calcular una sugerencia de calorías (el agua sí se pudo estimar)."
    };
  }

  const sexOffset = sex === "male" ? 5 : -161;
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + sexOffset;
  const factor = ACTIVITY_FACTORS[activity] || 1.375;
  const tdee = bmr * factor;

  // Déficit moderado y seguro (~500 kcal/día ≈ 0.45 kg/semana), con piso de seguridad.
  const floor = sex === "male" ? 1500 : 1200;
  let calorieGoal = Math.round((tdee - 500) / 10) * 10;
  if (calorieGoal < floor) calorieGoal = floor;

  return {
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calorieGoal,
    waterGoalMl,
    warning: null
  };
}
