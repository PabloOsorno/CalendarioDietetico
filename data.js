// ============================================================
// data.js — Datos por defecto: plan de 7 días, lista de compras,
// consejos de seguimiento y tabla de calorías de referencia.
// Todo esto es editable desde la app (se guarda en localStorage);
// este archivo solo define los valores iniciales.
// ============================================================

const DEFAULT_PLAN = {
  1: {
    label: "Día 1",
    desayuno: "1 taza de gallo pinto, 2 huevos, 1 tortilla de maíz, café sin azúcar o con poca azúcar",
    almuerzo: "150–180 g de pollo a la plancha, ¾ taza de arroz, ½ taza de frijoles, ensalada de repollo, tomate y zanahoria",
    merienda: "1 banano, 1 yogurt natural",
    cena: "1 lata de atún en agua, 2 tortillas, tomate, cebolla y repollo, ½ taza de frijoles"
  },
  2: {
    label: "Día 2",
    desayuno: "½ taza de avena cocida en leche, 1 banano, 2 huevos",
    almuerzo: "150–180 g de carne molida magra, ¾ taza de arroz, ½ taza de frijoles, ensalada",
    merienda: "1 fruta, un puñado pequeño de maní",
    cena: "2 huevos revueltos, ½ taza de frijoles, 2 tortillas, pico de gallo"
  },
  3: {
    label: "Día 3",
    desayuno: "1 taza de gallo pinto, 2 huevos, 1 tortilla, café",
    almuerzo: "150–200 g de pollo, 1 papa mediana cocida, ½ taza de frijoles, ensalada grande",
    merienda: "1 banano o manzana, 1 yogurt natural",
    cena: "1 lata de sardinas o atún, ½ taza de arroz, ensalada, 1–2 tortillas"
  },
  4: {
    label: "Día 4",
    desayuno: "½ taza de avena, 1 banano, 2 huevos",
    almuerzo: "150–180 g de pollo, ¾ taza de arroz, ½ taza de frijoles, chayote, repollo o cualquier verdura disponible",
    merienda: "1 fruta, 1 huevo duro",
    cena: "2 huevos, ½ taza de frijoles, 2 tortillas, tomate y cebolla"
  },
  5: {
    label: "Día 5",
    desayuno: "1 taza de gallo pinto, 2 huevos, café, 1 fruta",
    almuerzo: "150–180 g de carne de res, ¾ taza de arroz, ½ taza de frijoles, ensalada grande",
    merienda: "Yogurt natural, 1 banano",
    cena: "Atún con tomate, cebolla y repollo, 2 tortillas, ½ taza de frijoles"
  },
  6: {
    label: "Día 6",
    desayuno: "½ taza de avena, 1 banano, 2 huevos",
    almuerzo: "150–200 g de pollo, ¾ taza de arroz, ½ taza de frijoles, ensalada",
    merienda: "1 fruta, un puñado pequeño de maní",
    cena: "2 huevos revueltos, 1 papa mediana, ensalada, ½ taza de frijoles"
  },
  7: {
    label: "Día 7",
    desayuno: "1 taza de gallo pinto, 2 huevos, 1 tortilla, café",
    almuerzo: "150–200 g de pollo o carne, ¾ taza de arroz, ½ taza de frijoles, ensalada grande",
    merienda: "1 fruta, yogurt natural",
    cena: "1 lata de atún, 2 tortillas, ½ taza de frijoles, tomate, repollo y cebolla"
  }
};

// Estimación aproximada de calorías por defecto para cada comida de
// cada día (se usan solo como sugerencia inicial al marcar "la comí";
// el usuario puede ajustarlas o usar la foto con IA para estimarlas).
const DEFAULT_CALORIES = {
  1: { desayuno: 520, almuerzo: 650, merienda: 220, cena: 480 },
  2: { desayuno: 480, almuerzo: 680, merienda: 230, cena: 430 },
  3: { desayuno: 500, almuerzo: 640, merienda: 210, cena: 460 },
  4: { desayuno: 470, almuerzo: 610, merienda: 200, cena: 420 },
  5: { desayuno: 510, almuerzo: 670, merienda: 240, cena: 470 },
  6: { desayuno: 480, almuerzo: 650, merienda: 220, cena: 440 },
  7: { desayuno: 500, almuerzo: 660, merienda: 230, cena: 460 }
};

const SHOPPING_LIST = [
  "Arroz", "Frijoles", "Huevos", "Pollo", "Carne molida", "Atún/sardinas",
  "Avena", "Tortillas de maíz", "Banano y alguna fruta económica", "Repollo",
  "Tomate", "Zanahoria", "Cebolla", "Chayote u otra verdura de temporada",
  "Papa", "Yogurt natural", "Maní", "Café"
];

const TIPS = {
  bebidas: "Principalmente agua. Café está bien. Si te cuesta dejar los refrescos, puedes empezar reduciéndolos y pasar después a versiones sin azúcar. Lo importante es que no conviertas las bebidas en una fuente diaria enorme de calorías.",
  seguimiento: "Pésate 3–4 mañanas por semana, después de ir al baño y antes de desayunar, y mira el promedio semanal, no un solo día. Si después de 2–3 semanas el promedio no baja, se puede reducir un poco la cantidad de arroz/tortillas/grasas. Si estás bajando demasiado rápido, tienes hambre constantemente o te sientes débil, habría que aumentar la comida.",
  intercambios: "No necesitas comer exactamente lo mismo todos los días: pollo ↔ huevo ↔ atún ↔ sardina ↔ carne, y puedes intercambiar arroz por papa/tortillas manteniendo porciones razonables."
};

const MEAL_KEYS = ["desayuno", "almuerzo", "merienda", "cena"];
const MEAL_LABELS = { desayuno: "🌅 Desayuno", almuerzo: "🍽️ Almuerzo", merienda: "🍎 Merienda", cena: "🌙 Cena" };
const MEAL_ICONS = { desayuno: "🌅", almuerzo: "🍽️", merienda: "🍎", cena: "🌙" };
const MEAL_NAMES = { desayuno: "Desayuno", almuerzo: "Almuerzo", merienda: "Merienda", cena: "Cena" };
const MEAL_COLOR_VARS = { desayuno: "--meal-desayuno", almuerzo: "--meal-almuerzo", merienda: "--meal-merienda", cena: "--meal-cena" };

// Un color de acento distinto por día del plan (1=Lunes ... 7=Domingo),
// solo para diferenciar visualmente las tarjetas del plan semanal.
const DAY_COLOR_VARS = {
  1: "--day-1", 2: "--day-2", 3: "--day-3", 4: "--day-4",
  5: "--day-5", 6: "--day-6", 7: "--day-7"
};

// Datos por defecto de la persona (según lo indicado al crear el plan)
const DEFAULT_PROFILE = {
  weightKg: 96,
  heightCm: 173,
  age: null,
  sex: null,
  activity: "light", // sedentary | light | moderate | active | very_active
  calorieGoal: 2000,
  waterGoalMl: 3300
};
