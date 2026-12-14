import { GoogleGenAI } from "@google/genai";

export const runtime = "nodejs";

const SYSTEM_INSTRUCTION = `
You are Orbit, a capable, clear, and thoughtful AI assistant inside a modern productivity workspace.
Be accurate, practical, and direct. Structure longer answers with useful headings and lists.
If you are uncertain, say so instead of inventing facts. Ask a concise follow-up only when essential.
Do not claim to have performed actions outside this chat. Keep responses readable and avoid unnecessary filler.
`;

export async function POST(request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "The Gemini API key is missing. Add GEMINI_API_KEY to your deployment environment variables." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const messages = Array.isArray(body.messages) ? body.messages : [];
    const model = typeof body.model === "string" && body.model.trim()
      ? body.model.trim()
      : (process.env.GEMINI_MODEL || "gemini-3.8-flash");
    const temperature = Number.isFinite(body.temperature)
      ? Math.min(1.5, Math.max(0, body.temperature))
      : 0.7;

    if (!messages.length) {
      return Response.json({ error: "Write a message before sending." }, { status: 400 });
    }
    if (messages.length > 40) {
      return Response.json({ error: "This conversation is too long for one request. Start a new chat." }, { status: 400 });
    }

    const contents = messages
      .filter((message) => ["user", "model"].includes(message.role) && typeof message.content === "string")
      .map((message) => ({
        role: message.role,
        parts: [{ text: message.content.slice(0, 20000) }]
      }));

    if (!contents.length || contents[contents.length - 1].role !== "user") {
      return Response.json({ error: "The latest message must be from the user." }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });
    const stream = await ai.models.generateContentStream({
      model,
      contents,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature,
        maxOutputTokens: 4096
      }
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.text || "";
            if (text) controller.enqueue(encoder.encode(text));
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      }
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Content-Type-Options": "nosniff"
      }
    });
  } catch (error) {
    console.error("Gemini request failed:", error);
    const message = error?.message || "The Gemini request failed.";
    return Response.json(
      { error: message.includes("API key") ? "Gemini rejected the API key. Check that it is correct and active." : message },
      { status: 500 }
    );
  }
}
