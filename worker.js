const BASE = "Sei un tutor per studenti italiani. Rispondi in italiano, in testo semplice senza Markdown. Basati sul materiale dello studente, non inventare e marca con [Aggiunta] ciò che non vi è presente. ";

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("Backend attivo");
    if (!env.APP_PASSWORD || request.headers.get("x-app-password") !== env.APP_PASSWORD)
      return new Response("Password errata", { status: 401 });
    const body = await request.json();
    const model = env.MODEL || "gemini-3.5-flash-lite";
    const r = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: BASE + body.task }] },
        contents: body.messages.map(m => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: 8000 }
      })
    });
    const data = await r.json();
    if (!r.ok) return new Response(data.error?.message || "Errore del modello", { status: 502 });
    const text = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("");
    return text ? Response.json({ text }) : new Response("Risposta vuota", { status: 502 });
  }
};
