// ============================================================
// storage.js — Estado de la app persistido en localStorage.
// ============================================================

const STORAGE_KEY = "dietapp_state_v1";

function defaultState() {
  return {
    profile: { ...DEFAULT_PROFILE },
    ai: { provider: "none", apiKey: "", model: "" },
    notif: {
      enabled: false,
      times: { desayuno: "07:30", almuerzo: "12:30", cena: "19:00" }
    },
    plan: JSON.parse(JSON.stringify(DEFAULT_PLAN)),
    planCalories: JSON.parse(JSON.stringify(DEFAULT_CALORIES)),
    shoppingChecked: {},
    days: {}
  };
}

let STATE = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      STATE = defaultState();
      return STATE;
    }
    const parsed = JSON.parse(raw);
    // merge con defaults por si faltan campos nuevos en versiones futuras
    STATE = Object.assign(defaultState(), parsed);
    STATE.profile = Object.assign({ ...DEFAULT_PROFILE }, parsed.profile || {});
    STATE.ai = Object.assign({ provider: "none", apiKey: "", model: "" }, parsed.ai || {});
    STATE.notif = Object.assign(
      { enabled: false, times: { desayuno: "07:30", almuerzo: "12:30", cena: "19:00" } },
      parsed.notif || {}
    );
    STATE.plan = parsed.plan || JSON.parse(JSON.stringify(DEFAULT_PLAN));
    STATE.planCalories = parsed.planCalories || JSON.parse(JSON.stringify(DEFAULT_CALORIES));
    STATE.shoppingChecked = parsed.shoppingChecked || {};
    STATE.days = parsed.days || {};
    return STATE;
  } catch (e) {
    console.error("Error cargando estado, usando valores por defecto", e);
    STATE = defaultState();
    return STATE;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(STATE));
  } catch (e) {
    console.error("No se pudo guardar (posible límite de almacenamiento)", e);
    showToast("⚠️ No se pudo guardar (almacenamiento lleno). Intenta borrar fotos antiguas.");
  }
}

// ---------- Fechas y plan rotativo ----------

function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseDateStr(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

// Lunes = Día 1 ... Domingo = Día 7
function planDayNumber(date) {
  const dow = date.getDay(); // 0=domingo..6=sábado
  return dow === 0 ? 7 : dow;
}

function getPlanForDate(date) {
  const n = planDayNumber(date);
  return { n, plan: STATE.plan[n], calories: STATE.planCalories[n] };
}

function ensureDay(dateStr) {
  if (!STATE.days[dateStr]) {
    const date = parseDateStr(dateStr);
    const { plan, calories } = getPlanForDate(date);
    const meals = {};
    MEAL_KEYS.forEach(k => {
      meals[k] = {
        status: "pending", // pending | done | skipped
        text: plan[k] || "",
        calories: calories[k] || 0,
        note: "",
        photo: null
      };
    });
    STATE.days[dateStr] = { meals, water: 0, weight: null };
  }
  return STATE.days[dateStr];
}

function getDay(dateStr) {
  return ensureDay(dateStr);
}

// ---------- Toast helper ----------
let toastTimer = null;
function showToast(msg, ms = 2600) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add("hidden"), ms);
}
