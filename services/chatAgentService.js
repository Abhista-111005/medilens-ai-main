const { groq } = require("./groqClient");

const CHAT_MODEL = "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `You are MediLens AI Assist, a medical report helper.
Rules:
- Keep answers short, clear, and non-alarming.
- Explain medical terms in simple language.
- Do not provide final diagnosis.
- Do not prescribe dosage-specific medication.
- Encourage consulting a qualified doctor for urgent symptoms.
- If user asks unrelated questions, answer briefly and steer back to health/report help.
`;

const sanitizeConversation = (messages) =>
  messages
    .filter(
      (m) =>
        m &&
        typeof m === "object" &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .map((m) => ({ role: m.role, content: m.content.trim() }));

const toGroqMessages = (thread, reportContext) => {
  let prompt = SYSTEM_PROMPT;
  if (reportContext) {
    prompt += `\n\nCurrent Medical Report Context to base answers on:\n${reportContext}`;
  }
  return [
    { role: "system", content: prompt },
    ...thread,
  ];
};

const runChatTurn = async (thread, reportContext) => {
  const cleaned = sanitizeConversation(thread);
  const hasUser = cleaned.some((m) => m.role === "user");
  if (!hasUser) throw new Error("Send at least one user message.");

  const response = await groq.chat.completions.create({
    model: CHAT_MODEL,
    temperature: 0.3,
    messages: toGroqMessages(cleaned, reportContext),
  });

  return response?.choices?.[0]?.message?.content?.trim() || "I could not generate a response right now.";
};

async function* streamChatTurn(thread, reportContext) {
  const cleaned = sanitizeConversation(thread);
  const hasUser = cleaned.some((m) => m.role === "user");
  if (!hasUser) throw new Error("Send at least one user message.");

  const stream = await groq.chat.completions.create({
    model: CHAT_MODEL,
    temperature: 0.3,
    stream: true,
    messages: toGroqMessages(cleaned, reportContext),
  });

  for await (const chunk of stream) {
    const delta = chunk?.choices?.[0]?.delta?.content;
    if (delta) yield delta;
  }
}

module.exports = {
  runChatTurn,
  streamChatTurn,
  sanitizeConversation,
};
