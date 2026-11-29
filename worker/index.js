// Cloudflare Worker que hace de endpoint HTTPS de la skill de Alexa "La Guarida de Loba".
// Reutiliza el mismo manejador que la versión Lambda (../lambda/index.js).
import lambda from "../lambda/index.js";

const MAX_AGE_SECONDS = 150;

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json;charset=UTF-8" },
  });
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") {
      return json({ ok: true, service: "guarida-de-loba-alexa" });
    }
    let event;
    try {
      event = await request.json();
    } catch {
      return json({ error: "JSON no válido" }, 400);
    }
    const appId =
      (event.context && event.context.System && event.context.System.application && event.context.System.application.applicationId) ||
      (event.session && event.session.application && event.session.application.applicationId);
    const allowed = (env.SKILL_ID || "").split(",").map((x) => x.trim()).filter(Boolean);
    if (allowed.length && !allowed.includes(appId)) {
      return json({ error: "skill no autorizada" }, 403);
    }
    const ts = event.request && Date.parse(event.request.timestamp);
    if (!ts || Math.abs(Date.now() - ts) > MAX_AGE_SECONDS * 1000) {
      return json({ error: "petición caducada" }, 400);
    }
    return json(await lambda.handler(event));
  },
};
