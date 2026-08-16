// ============================================================
// notifications.js — Recordatorios locales "best effort".
// iOS solo permite notificaciones (incluso locales) para apps
// instaladas en pantalla de inicio (Safari > Compartir > Añadir a
// inicio) y mientras la app se abre de vez en cuando: no hay forma
// de despertar la app en segundo plano sin un servidor push propio.
// ============================================================

let swRegistration = null;
const NOTIFIED_FLAG_PREFIX = "dietapp_notified_";

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return null;
  try {
    swRegistration = await navigator.serviceWorker.register("service-worker.js");
    return swRegistration;
  } catch (e) {
    console.error("No se pudo registrar el service worker", e);
    return null;
  }
}

async function requestNotificationPermission() {
  if (!("Notification" in window)) {
    showToast("Tu navegador no soporta notificaciones.");
    return false;
  }
  await registerServiceWorker();
  const perm = await Notification.requestPermission();
  return perm === "granted";
}

async function fireLocalNotification(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  try {
    if (swRegistration) {
      await swRegistration.showNotification(title, {
        body,
        icon: "icon-192.png",
        badge: "icon-192.png"
      });
    } else {
      new Notification(title, { body, icon: "icon-192.png" });
    }
  } catch (e) {
    console.error("No se pudo mostrar la notificación", e);
  }
}

function alreadyNotifiedToday(key) {
  const today = toDateStr(new Date());
  return sessionStorage.getItem(NOTIFIED_FLAG_PREFIX + today + "_" + key) === "1";
}
function markNotifiedToday(key) {
  const today = toDateStr(new Date());
  sessionStorage.setItem(NOTIFIED_FLAG_PREFIX + today + "_" + key, "1");
}

const MEAL_NOTIF_TEXT = {
  desayuno: "¿Ya desayunaste? Registra tu comida en la app 🌅",
  almuerzo: "¿Ya almorzaste? Registra tu comida en la app 🍽️",
  cena: "¿Ya cenaste? Registra tu comida en la app 🌙"
};

/** Revisa si alguna comida cuyo horario ya pasó sigue sin registrarse, y avisa. */
function checkMealReminders() {
  if (!STATE.notif.enabled || Notification.permission !== "granted") return;
  const now = new Date();
  const todayStr = toDateStr(now);
  const day = getDay(todayStr);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  ["desayuno", "almuerzo", "cena"].forEach(mealKey => {
    const timeStr = STATE.notif.times[mealKey];
    if (!timeStr) return;
    const [h, m] = timeStr.split(":").map(Number);
    const mealMinutes = h * 60 + m;
    // Ventana: desde la hora programada hasta 3 horas después
    if (nowMinutes >= mealMinutes && nowMinutes <= mealMinutes + 180) {
      if (day.meals[mealKey].status === "pending" && !alreadyNotifiedToday(mealKey)) {
        fireLocalNotification("Calendario Dietético", MEAL_NOTIF_TEXT[mealKey]);
        markNotifiedToday(mealKey);
      }
    }
  });

  // Recordatorio de agua: si vamos muy por debajo de la meta a media tarde
  if (nowMinutes >= 15 * 60 && nowMinutes <= 21 * 60) {
    const waterKey = "water";
    const goal = STATE.profile.waterGoalMl || 3000;
    if (day.water < goal * 0.5 && !alreadyNotifiedToday(waterKey)) {
      fireLocalNotification("Calendario Dietético", "💧 Vas bajo en agua hoy. ¡Toma un vaso!");
      markNotifiedToday(waterKey);
    }
  }
}

/** Se llama al iniciar la app y cada vez que la pestaña vuelve a estar visible. */
function initReminders() {
  if (STATE.notif.enabled && "Notification" in window && Notification.permission === "granted") {
    registerServiceWorker();
  }
  checkMealReminders();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkMealReminders();
  });
  // Revisión periódica mientras la app permanece abierta en primer plano.
  setInterval(checkMealReminders, 15 * 60 * 1000);
}
