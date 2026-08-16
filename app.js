// ============================================================
// app.js — Wiring principal de la UI.
// ============================================================

const WEEKDAY_ABBR = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const WEEKDAY_FULL = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const PLAN_DAY_WEEKDAY_NAME = { 1: "Lunes", 2: "Martes", 3: "Miércoles", 4: "Jueves", 5: "Viernes", 6: "Sábado", 7: "Domingo" };

let currentDate = new Date();
let currentWeekStart = mondayOf(new Date());
let pendingPhotoMealKey = null;
let pendingPhotoDataUrl = null;

function mondayOf(date) {
  const d = new Date(date);
  const dow = d.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

// ============================================================
// INIT
// ============================================================
document.addEventListener("DOMContentLoaded", () => {
  loadState();
  wireTabs();
  wireDateNav();
  wireWeekNav();
  wireWaterControls();
  wireWeightControls();
  wireSettingsForm();
  wirePhotoModal();
  wireDataButtons();

  loadSettingsIntoForm();
  renderToday();
  renderWeek();
  renderPlanTab();

  initReminders();

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
});

// ============================================================
// TABS
// ============================================================
function wireTabs() {
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + btn.dataset.tab).classList.add("active");
      if (btn.dataset.tab === "semana") renderWeek();
    });
  });
}

// ============================================================
// VISTA: HOY — navegación de fecha
// ============================================================
function wireDateNav() {
  document.getElementById("prevDay").addEventListener("click", () => {
    currentDate.setDate(currentDate.getDate() - 1);
    renderToday();
  });
  document.getElementById("nextDay").addEventListener("click", () => {
    currentDate.setDate(currentDate.getDate() + 1);
    renderToday();
  });
  document.getElementById("todayBtn").addEventListener("click", () => {
    currentDate = new Date();
    renderToday();
  });
}

function renderToday() {
  const dateStr = toDateStr(currentDate);
  const day = getDay(dateStr);
  const { n } = getPlanForDate(currentDate);

  const isToday = toDateStr(new Date()) === dateStr;
  document.getElementById("dayLabel").textContent =
    (isToday ? "Hoy · " : "") + WEEKDAY_FULL[currentDate.getDay()] + " " +
    currentDate.getDate() + "/" + (currentDate.getMonth() + 1);
  document.getElementById("planLabel").textContent = `Plan sugerido: Día ${n}`;
  document.getElementById("dateSubtitle").textContent = new Date().toLocaleDateString("es-CR", {
    weekday: "long", day: "numeric", month: "long"
  });

  renderMeals(dateStr, day);
  renderSummary(dateStr, day);
  renderWaterUI(day);
  renderWeightUI(dateStr, day);
}

// ============================================================
// COMIDAS
// ============================================================
function renderMeals(dateStr, day) {
  const container = document.getElementById("mealsContainer");
  container.innerHTML = "";

  MEAL_KEYS.forEach(key => {
    const meal = day.meals[key];
    const card = document.createElement("div");
    card.className = "meal-card status-" + meal.status;
    card.style.setProperty("--meal-color", `var(${MEAL_COLOR_VARS[key]})`);

    const badgeClass = meal.status === "done" ? "badge-done" : meal.status === "skipped" ? "badge-skipped" : "badge-pending";
    const badgeText = meal.status === "done" ? "✓ Registrado" : meal.status === "skipped" ? "No lo hice" : "Pendiente";

    card.innerHTML = `
      <div class="meal-head">
        <div class="meal-title-wrap">
          <span class="meal-icon-chip">${MEAL_ICONS[key]}</span>
          <span class="meal-title">${MEAL_NAMES[key]}</span>
        </div>
        <span class="meal-status-badge ${badgeClass}">${badgeText}</span>
      </div>
      <div class="meal-suggestion">
        <textarea rows="2" data-role="text">${escapeHtml(meal.text)}</textarea>
      </div>
      <div class="meal-actions">
        <button class="meal-action-btn ${meal.status === "done" ? "selected done" : ""}" data-action="done">✅ Lo comí</button>
        <button class="meal-action-btn ${meal.status === "skipped" ? "selected skipped" : ""}" data-action="skipped">❌ No lo hice</button>
      </div>
      <div class="meal-detail ${meal.status === "done" ? "" : "hidden"}" data-role="detail">
        <div class="meal-detail-row">
          <label>Calorías aprox.:</label>
          <input type="number" data-role="calories" value="${meal.calories || 0}" min="0" step="10">
          <span class="muted small">kcal</span>
        </div>
        <button class="meal-photo-btn" data-role="photoBtn">
          ${meal.photo ? '<img class="meal-thumb" src="' + meal.photo + '"> Cambiar foto / re-analizar' : "📷 Agregar foto (estimar calorías con IA)"}
        </button>
        <input type="text" class="meal-note-input" data-role="note" placeholder="Nota (opcional)" value="${escapeAttr(meal.note || "")}">
      </div>
    `;

    // text edit
    const textarea = card.querySelector('[data-role="text"]');
    textarea.addEventListener("blur", () => {
      meal.text = textarea.value;
      saveState();
    });

    // status buttons
    card.querySelectorAll(".meal-action-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        const action = btn.dataset.action;
        if (meal.status === action) {
          meal.status = "pending";
        } else {
          meal.status = action;
          if (action === "skipped") {
            meal.calories = 0;
          } else if (action === "done" && !meal.calories) {
            const { calories } = getPlanForDate(currentDate);
            meal.calories = calories[key] || 0;
          }
        }
        saveState();
        renderMeals(dateStr, day);
        renderSummary(dateStr, day);
      });
    });

    // calories input
    const calInput = card.querySelector('[data-role="calories"]');
    if (calInput) {
      calInput.addEventListener("input", () => {
        meal.calories = Number(calInput.value) || 0;
        saveState();
        renderSummary(dateStr, day);
      });
    }

    // note input
    const noteInput = card.querySelector('[data-role="note"]');
    if (noteInput) {
      noteInput.addEventListener("blur", () => {
        meal.note = noteInput.value;
        saveState();
      });
    }

    // photo button
    const photoBtn = card.querySelector('[data-role="photoBtn"]');
    if (photoBtn) {
      photoBtn.addEventListener("click", () => openPhotoModal(key, dateStr, day));
    }

    container.appendChild(card);
  });
}

function renderSummary(dateStr, day) {
  const goal = STATE.profile.calorieGoal || 2000;
  const total = MEAL_KEYS.reduce((sum, k) => sum + (day.meals[k].status === "done" ? (day.meals[k].calories || 0) : 0), 0);
  const loggedCount = MEAL_KEYS.filter(k => day.meals[k].status !== "pending").length;

  document.getElementById("calConsumed").textContent = total;
  document.getElementById("calGoalLabel").textContent = goal;
  document.getElementById("mealsLoggedCount").textContent = `${loggedCount}/4`;

  const ring = document.getElementById("calRing");
  const circumference = 2 * Math.PI * 52;
  const pct = Math.min(1, total / goal);
  ring.style.strokeDashoffset = circumference * (1 - pct);
  ring.style.stroke = total > goal ? "var(--status-warning)" : "var(--series-blue)";

  document.getElementById("waterConsumed").textContent = day.water || 0;
  document.getElementById("waterGoalLabel").textContent = STATE.profile.waterGoalMl || 3300;

  document.getElementById("weightTodayLabel").textContent = day.weight != null ? `${day.weight} kg` : "— kg";
}

// ============================================================
// AGUA
// ============================================================
function wireWaterControls() {
  document.querySelectorAll(".water-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const dateStr = toDateStr(currentDate);
      const day = getDay(dateStr);
      const delta = Number(btn.dataset.ml);
      day.water = Math.max(0, (day.water || 0) + delta);
      saveState();
      renderWaterUI(day);
      renderSummary(dateStr, day);
    });
  });
}

function renderWaterUI(day) {
  const goal = STATE.profile.waterGoalMl || 3300;
  const pct = Math.min(100, Math.round(((day.water || 0) / goal) * 100));
  document.getElementById("waterBarFill").style.width = pct + "%";
  document.getElementById("waterAmountLabel").textContent = `${day.water || 0} ml`;
}

// ============================================================
// PESO
// ============================================================
function wireWeightControls() {
  document.getElementById("saveWeightBtn").addEventListener("click", () => {
    const input = document.getElementById("weightInput");
    const val = Number(input.value);
    if (!val || val <= 0) {
      showToast("Ingresa un peso válido.");
      return;
    }
    const dateStr = toDateStr(currentDate);
    const day = getDay(dateStr);
    day.weight = val;
    STATE.profile.weightKg = val;
    saveState();
    input.value = "";
    renderSummary(dateStr, day);
    showToast("⚖️ Peso guardado.");
  });
}

function renderWeightUI(dateStr, day) {
  document.getElementById("weightInput").value = "";
}

// ============================================================
// SEMANA
// ============================================================
function wireWeekNav() {
  document.getElementById("prevWeek").addEventListener("click", () => {
    currentWeekStart.setDate(currentWeekStart.getDate() - 7);
    renderWeek();
  });
  document.getElementById("nextWeek").addEventListener("click", () => {
    currentWeekStart.setDate(currentWeekStart.getDate() + 7);
    renderWeek();
  });
}

function renderWeek() {
  const dates = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(currentWeekStart);
    d.setDate(d.getDate() + i);
    dates.push(d);
  }
  const labels = dates.map(d => WEEKDAY_ABBR[d.getDay()]);
  const todayStr = toDateStr(new Date());

  const calTotals = [];
  const waterTotals = [];
  const weights = [];
  const skipped = [];

  dates.forEach(d => {
    const dateStr = toDateStr(d);
    const day = getDay(dateStr);
    const calTotal = MEAL_KEYS.reduce((s, k) => s + (day.meals[k].status === "done" ? (day.meals[k].calories || 0) : 0), 0);
    calTotals.push(calTotal);
    waterTotals.push(day.water || 0);
    weights.push(day.weight != null ? day.weight : null);

    const isPast = dateStr < todayStr;
    MEAL_KEYS.forEach(k => {
      const status = day.meals[k].status;
      if (status === "skipped" || (status === "pending" && isPast)) {
        skipped.push(`${WEEKDAY_FULL[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} — ${MEAL_LABELS[k]}`);
      }
    });
  });

  const end = dates[6];
  document.getElementById("weekRangeLabel").textContent =
    `${currentWeekStart.getDate()}/${currentWeekStart.getMonth() + 1} – ${end.getDate()}/${end.getMonth() + 1}`;

  renderBarChart(document.getElementById("calChart"), {
    labels, values: calTotals, goal: STATE.profile.calorieGoal, colorVar: "--series-blue", unit: "kcal"
  });
  renderBarChart(document.getElementById("waterChart"), {
    labels, values: waterTotals, goal: STATE.profile.waterGoalMl, colorVar: "--series-aqua", unit: "ml"
  });
  renderLineChart(document.getElementById("weightChart"), {
    labels, values: weights, colorVar: "--series-orange", unit: "kg"
  });

  const avgCal = Math.round(calTotals.reduce((a, b) => a + b, 0) / 7);
  const avgWater = Math.round(waterTotals.reduce((a, b) => a + b, 0) / 7);
  document.getElementById("calAvgLabel").textContent = avgCal;
  document.getElementById("waterAvgLabel").textContent = avgWater;

  const skippedList = document.getElementById("skippedList");
  skippedList.innerHTML = "";
  if (skipped.length === 0) {
    skippedList.innerHTML = "<li>¡Todo registrado esta semana! 🎉</li>";
  } else {
    skipped.forEach(s => {
      const li = document.createElement("li");
      li.textContent = s;
      skippedList.appendChild(li);
    });
  }
}

// ============================================================
// PLAN
// ============================================================
function renderPlanTab() {
  const editor = document.getElementById("planEditor");
  editor.innerHTML = "";
  editor.className = "plan-days-grid";

  for (let n = 1; n <= 7; n++) {
    const dayPlan = STATE.plan[n];
    const dayCal = STATE.planCalories[n];

    const card = document.createElement("div");
    card.className = "day-card";
    card.style.setProperty("--day-color", `var(${DAY_COLOR_VARS[n]})`);

    let rowsHtml = "";
    MEAL_KEYS.forEach(key => {
      rowsHtml += `
        <div class="plan-meal-row" style="--meal-color:var(${MEAL_COLOR_VARS[key]})">
          <span class="meal-icon-chip">${MEAL_ICONS[key]}</span>
          <div class="plan-meal-fields">
            <span class="meal-type-name">${MEAL_NAMES[key]}</span>
            <textarea rows="2" data-n="${n}" data-key="${key}" data-role="planText">${escapeHtml(dayPlan[key] || "")}</textarea>
            <div class="plan-meal-kcal">
              <input type="number" step="10" min="0" data-n="${n}" data-key="${key}" data-role="planCal" value="${dayCal[key] || 0}">
              <span>kcal aprox.</span>
            </div>
          </div>
        </div>
      `;
    });

    card.innerHTML = `
      <div class="day-card-header">
        <span class="day-card-badge">${n}</span>
        <div>
          <h4>${dayPlan.label}</h4>
          <span class="day-weekday">${PLAN_DAY_WEEKDAY_NAME[n]}</span>
        </div>
      </div>
      <div class="day-card-body">${rowsHtml}</div>
    `;
    editor.appendChild(card);
  }

  editor.querySelectorAll('[data-role="planText"]').forEach(el => {
    el.addEventListener("blur", () => {
      STATE.plan[el.dataset.n][el.dataset.key] = el.value;
      saveState();
    });
  });
  editor.querySelectorAll('[data-role="planCal"]').forEach(el => {
    el.addEventListener("blur", () => {
      STATE.planCalories[el.dataset.n][el.dataset.key] = Number(el.value) || 0;
      saveState();
    });
  });

  renderShoppingList();
  document.getElementById("tipBebidas").textContent = TIPS.bebidas;
  document.getElementById("tipSeguimiento").textContent = TIPS.seguimiento;
  document.getElementById("tipIntercambios").textContent = TIPS.intercambios;
}

function renderShoppingList() {
  const ul = document.getElementById("shoppingList");
  ul.innerHTML = "";
  SHOPPING_LIST.forEach(item => {
    const li = document.createElement("li");
    const checked = !!STATE.shoppingChecked[item];
    li.innerHTML = `<label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
      <input type="checkbox" ${checked ? "checked" : ""}> <span style="${checked ? "text-decoration:line-through;color:var(--text-muted);" : ""}">${item}</span>
    </label>`;
    const checkbox = li.querySelector("input");
    checkbox.addEventListener("change", () => {
      STATE.shoppingChecked[item] = checkbox.checked;
      saveState();
      renderShoppingList();
    });
    ul.appendChild(li);
  });
}

// ============================================================
// AJUSTES
// ============================================================
function loadSettingsIntoForm() {
  const p = STATE.profile;
  document.getElementById("settingWeight").value = p.weightKg || "";
  document.getElementById("settingHeight").value = p.heightCm || "";
  document.getElementById("settingAge").value = p.age || "";
  document.getElementById("settingSex").value = p.sex || "";
  document.getElementById("settingActivity").value = p.activity || "light";
  document.getElementById("settingCalGoal").value = p.calorieGoal || "";
  document.getElementById("settingWaterGoal").value = p.waterGoalMl || "";

  document.getElementById("settingAiProvider").value = STATE.ai.provider || "none";
  document.getElementById("settingAiKey").value = STATE.ai.apiKey || "";
  document.getElementById("settingAiModel").value = STATE.ai.model || "";
  updateAiStatusLabel();

  document.getElementById("timeDesayuno").value = STATE.notif.times.desayuno;
  document.getElementById("timeAlmuerzo").value = STATE.notif.times.almuerzo;
  document.getElementById("timeCena").value = STATE.notif.times.cena;
  updateNotifStatusLabel();
}

function wireSettingsForm() {
  document.getElementById("calcGoalsBtn").addEventListener("click", () => {
    const profile = {
      weightKg: Number(document.getElementById("settingWeight").value) || null,
      heightCm: Number(document.getElementById("settingHeight").value) || null,
      age: Number(document.getElementById("settingAge").value) || null,
      sex: document.getElementById("settingSex").value || null,
      activity: document.getElementById("settingActivity").value
    };
    const result = calcSuggestedGoals(profile);
    const label = document.getElementById("calcResultLabel");
    if (!result) {
      label.textContent = "Agrega al menos peso y estatura.";
      return;
    }
    document.getElementById("settingWaterGoal").value = result.waterGoalMl;
    if (result.calorieGoal) {
      document.getElementById("settingCalGoal").value = result.calorieGoal;
      label.textContent = `TMB estimada: ${result.bmr} kcal · Gasto total: ${result.tdee} kcal · Sugerido para bajar de peso de forma gradual: ${result.calorieGoal} kcal/día. Ajusta si sientes hambre constante o bajas muy rápido.`;
    } else {
      label.textContent = result.warning;
    }
  });

  document.getElementById("saveGoalsBtn").addEventListener("click", () => {
    STATE.profile.weightKg = Number(document.getElementById("settingWeight").value) || STATE.profile.weightKg;
    STATE.profile.heightCm = Number(document.getElementById("settingHeight").value) || STATE.profile.heightCm;
    STATE.profile.age = Number(document.getElementById("settingAge").value) || null;
    STATE.profile.sex = document.getElementById("settingSex").value || null;
    STATE.profile.activity = document.getElementById("settingActivity").value;
    STATE.profile.calorieGoal = Number(document.getElementById("settingCalGoal").value) || STATE.profile.calorieGoal;
    STATE.profile.waterGoalMl = Number(document.getElementById("settingWaterGoal").value) || STATE.profile.waterGoalMl;
    saveState();
    showToast("🎯 Metas guardadas.");
    renderToday();
  });

  document.getElementById("saveAiBtn").addEventListener("click", () => {
    STATE.ai.provider = document.getElementById("settingAiProvider").value;
    STATE.ai.apiKey = document.getElementById("settingAiKey").value.trim();
    STATE.ai.model = document.getElementById("settingAiModel").value.trim();
    saveState();
    updateAiStatusLabel();
    showToast("🤖 Configuración de IA guardada.");
  });

  document.getElementById("enableNotifBtn").addEventListener("click", async () => {
    const granted = await requestNotificationPermission();
    STATE.notif.enabled = granted;
    saveState();
    updateNotifStatusLabel();
    if (granted) {
      showToast("🔔 Recordatorios activados en este dispositivo.");
      checkMealReminders();
    } else {
      showToast("No se activaron los permisos de notificación.");
    }
  });

  document.getElementById("saveTimesBtn").addEventListener("click", () => {
    STATE.notif.times.desayuno = document.getElementById("timeDesayuno").value;
    STATE.notif.times.almuerzo = document.getElementById("timeAlmuerzo").value;
    STATE.notif.times.cena = document.getElementById("timeCena").value;
    saveState();
    showToast("⏰ Horarios guardados.");
  });
}

function updateAiStatusLabel() {
  const label = document.getElementById("aiStatusLabel");
  if (STATE.ai.provider === "none" || !STATE.ai.apiKey) {
    label.textContent = "IA desactivada: al registrar una comida podrás anotar las calorías manualmente.";
  } else {
    label.textContent = `IA activa con ${STATE.ai.provider === "openai" ? "OpenAI" : "Anthropic (Claude)"}. Se usará al analizar fotos de comidas.`;
  }
}

function updateNotifStatusLabel() {
  const label = document.getElementById("notifStatusLabel");
  const supported = "Notification" in window;
  if (!supported) {
    label.textContent = "Este navegador no soporta notificaciones.";
  } else if (STATE.notif.enabled && Notification.permission === "granted") {
    label.textContent = "✅ Recordatorios activados en este dispositivo.";
  } else {
    label.textContent = "Recordatorios no activados todavía.";
  }
}

// ============================================================
// MODAL DE FOTO / IA
// ============================================================
function wirePhotoModal() {
  document.getElementById("closePhotoModal").addEventListener("click", closePhotoModal);
  document.getElementById("photoModal").addEventListener("click", (e) => {
    if (e.target.id === "photoModal") closePhotoModal();
  });
  document.getElementById("choosePhotoBtn").addEventListener("click", () => {
    document.getElementById("photoInput").click();
  });
  document.getElementById("photoInput").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file);
      pendingPhotoDataUrl = dataUrl;
      const preview = document.getElementById("photoPreview");
      preview.src = dataUrl;
      document.getElementById("photoPreviewWrap").classList.remove("hidden");

      // Guarda la foto de inmediato en el día actual, aunque no se analice con IA.
      const dateStr = toDateStr(currentDate);
      const day = getDay(dateStr);
      day.meals[pendingPhotoMealKey].photo = dataUrl;
      if (day.meals[pendingPhotoMealKey].status === "pending") {
        day.meals[pendingPhotoMealKey].status = "done";
      }
      saveState();
      renderMeals(dateStr, day);
      renderSummary(dateStr, day);

      const analyzeBtn = document.getElementById("analyzePhotoBtn");
      if (STATE.ai.provider !== "none" && STATE.ai.apiKey) {
        analyzeBtn.classList.remove("hidden");
        document.getElementById("photoAiStatus").textContent = "Foto guardada. Toca \"Analizar\" para estimar las calorías.";
      } else {
        analyzeBtn.classList.add("hidden");
        document.getElementById("photoAiStatus").textContent = "Foto guardada. Configura un proveedor de IA en Ajustes para estimar calorías automáticamente.";
      }
    } catch (err) {
      console.error(err);
      document.getElementById("photoAiStatus").textContent = "No se pudo procesar la imagen.";
    }
  });

  document.getElementById("analyzePhotoBtn").addEventListener("click", async () => {
    if (!pendingPhotoDataUrl || !pendingPhotoMealKey) return;
    const statusEl = document.getElementById("photoAiStatus");
    const analyzeBtn = document.getElementById("analyzePhotoBtn");
    analyzeBtn.disabled = true;
    statusEl.textContent = "✨ Analizando la foto, un momento...";

    const dateStr = toDateStr(currentDate);
    const day = getDay(dateStr);
    const mealText = day.meals[pendingPhotoMealKey].text;

    try {
      const result = await analyzePhotoForCalories(pendingPhotoDataUrl, mealText);
      day.meals[pendingPhotoMealKey].calories = result.calories;
      day.meals[pendingPhotoMealKey].status = "done";
      if (result.description) {
        day.meals[pendingPhotoMealKey].note = result.description;
      }
      saveState();
      renderMeals(dateStr, day);
      renderSummary(dateStr, day);
      statusEl.textContent = `✅ Estimado: ${result.calories} kcal. ${result.description || ""}`;
      showToast(`✨ Calorías estimadas: ${result.calories} kcal`);
      setTimeout(closePhotoModal, 1600);
    } catch (err) {
      console.error(err);
      statusEl.textContent = "⚠️ " + err.message;
    } finally {
      analyzeBtn.disabled = false;
    }
  });
}

function openPhotoModal(mealKey, dateStr, day) {
  pendingPhotoMealKey = mealKey;
  pendingPhotoDataUrl = day.meals[mealKey].photo || null;
  document.getElementById("photoModalTitle").textContent = `Foto — ${MEAL_LABELS[mealKey]}`;
  document.getElementById("photoInput").value = "";
  document.getElementById("photoAiStatus").textContent = "";

  const preview = document.getElementById("photoPreview");
  const wrap = document.getElementById("photoPreviewWrap");
  const analyzeBtn = document.getElementById("analyzePhotoBtn");

  if (pendingPhotoDataUrl) {
    preview.src = pendingPhotoDataUrl;
    wrap.classList.remove("hidden");
    if (STATE.ai.provider !== "none" && STATE.ai.apiKey) {
      analyzeBtn.classList.remove("hidden");
    } else {
      analyzeBtn.classList.add("hidden");
    }
  } else {
    wrap.classList.add("hidden");
    analyzeBtn.classList.add("hidden");
  }

  document.getElementById("photoModal").classList.remove("hidden");
}

function closePhotoModal() {
  document.getElementById("photoModal").classList.add("hidden");
  pendingPhotoMealKey = null;
  pendingPhotoDataUrl = null;
}

// ============================================================
// DATOS: exportar / borrar
// ============================================================
function wireDataButtons() {
  document.getElementById("exportBtn").addEventListener("click", () => {
    const blob = new Blob([JSON.stringify(STATE, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `calendario-dietetico-backup-${toDateStr(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById("resetBtn").addEventListener("click", () => {
    if (!confirm("¿Seguro que quieres borrar todos los datos guardados en este dispositivo? Esta acción no se puede deshacer.")) return;
    localStorage.removeItem(STORAGE_KEY);
    STATE = defaultState();
    saveState();
    loadSettingsIntoForm();
    renderToday();
    renderWeek();
    renderPlanTab();
    showToast("🗑️ Datos borrados.");
  });
}

// ============================================================
// Utilidades
// ============================================================
function escapeHtml(str) {
  return String(str || "").replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}
function escapeAttr(str) {
  return escapeHtml(str);
}
