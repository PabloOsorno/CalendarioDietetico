// ============================================================
// ai.js — Compresión de fotos y estimación de calorías vía IA.
// Llama directamente desde el navegador a la API del proveedor
// elegido, usando la API key guardada solo en localStorage.
// ============================================================

/** Redimensiona/comprime una imagen (File) y devuelve un dataURL JPEG. */
function compressImageFile(file, maxWidth = 800, quality = 0.6) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("No se pudo leer la imagen"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("No se pudo procesar la imagen"));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function extractJson(text) {
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error("Respuesta de la IA no contenía JSON");
  return JSON.parse(match[0]);
}

const AI_SYSTEM_PROMPT =
  "Eres un nutricionista experto en estimar calorías a partir de fotos de comida casera " +
  "(cocina costarricense: gallo pinto, arroz, frijoles, pollo, huevos, tortillas, ensaladas, etc). " +
  "Observa la foto y estima las calorías totales del plato completo que se ve. " +
  "Responde ÚNICAMENTE con un objeto JSON válido, sin texto adicional ni markdown, con este formato exacto: " +
  '{"calories": <número entero>, "description": "<breve descripción de lo que identificaste y cómo llegaste al estimado, máx 200 caracteres>"}';

/**
 * @param {string} dataUrl - imagen en base64 (dataURL)
 * @param {string} mealContext - texto del plan/comida para dar contexto
 * @returns {Promise<{calories:number, description:string}>}
 */
async function analyzePhotoForCalories(dataUrl, mealContext) {
  const { provider, apiKey, model } = STATE.ai;
  if (provider === "none" || !apiKey) {
    throw new Error("Configura un proveedor de IA y tu API key en Ajustes primero.");
  }

  if (provider === "openai") {
    return await analyzeWithOpenAI(dataUrl, mealContext, apiKey, model);
  } else if (provider === "anthropic") {
    return await analyzeWithAnthropic(dataUrl, mealContext, apiKey, model);
  }
  throw new Error("Proveedor de IA no reconocido.");
}

async function analyzeWithOpenAI(dataUrl, mealContext, apiKey, model) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || "gpt-4o-mini",
      max_tokens: 300,
      messages: [
        { role: "system", content: AI_SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: `Comida planeada según el plan (puede variar de lo real): ${mealContext || "sin contexto"}. Estima las calorías de lo que realmente aparece en la foto.` },
            { type: "image_url", image_url: { url: dataUrl } }
          ]
        }
      ]
    })
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Error de OpenAI (${res.status}): ${errBody.slice(0, 200)}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || "";
  const parsed = extractJson(content);
  return { calories: Math.round(Number(parsed.calories) || 0), description: parsed.description || "" };
}

async function analyzeWithAnthropic(dataUrl, mealContext, apiKey, model) {
  const commaIdx = dataUrl.indexOf(",");
  const base64Data = dataUrl.slice(commaIdx + 1);
  const mediaType = dataUrl.slice(5, dataUrl.indexOf(";")); // e.g. image/jpeg

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: model || "claude-3-5-sonnet-latest",
      max_tokens: 300,
      system: AI_SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: base64Data } },
            { type: "text", text: `Comida planeada según el plan (puede variar de lo real): ${mealContext || "sin contexto"}. Estima las calorías de lo que realmente aparece en la foto.` }
          ]
        }
      ]
    })
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Error de Anthropic (${res.status}): ${errBody.slice(0, 200)}`);
  }
  const data = await res.json();
  const content = data.content?.[0]?.text || "";
  const parsed = extractJson(content);
  return { calories: Math.round(Number(parsed.calories) || 0), description: parsed.description || "" };
}
