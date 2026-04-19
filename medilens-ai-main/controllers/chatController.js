const {
    runChatTurn,
    streamChatTurn,
    sanitizeConversation,
  } = require("../services/chatAgentService");
  
  /**
   * POST /chat
   * Body:
   *   - messages: { role: "user"|"assistant", content: string }[]  (chronological thread)
   *   - stream?: boolean  — if true, response is text/event-stream (SSE)
   *   - reportContext?: string — context of the medical report
   *
   * Client keeps conversation history; server prepends safety system prompt.
   */
  const postChat = async (req, res) => {
    const { messages, stream: wantStream, reportContext } = req.body || {};
  
    const thread = sanitizeConversation(Array.isArray(messages) ? messages : []);
    if (thread.length === 0) {
      return res.status(400).json({
        message:
          "Invalid or empty `messages`. Send [{ \"role\": \"user\", \"content\": \"...\" }, ...] with alternating user/assistant turns.",
      });
    }
  
    try {
      if (wantStream === true || wantStream === "true") {
        res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
        res.setHeader("Cache-Control", "no-cache, no-transform");
        res.setHeader("Connection", "keep-alive");
        res.flushHeaders?.();
  
        try {
          for await (const piece of streamChatTurn(thread, reportContext)) {
            res.write(`data: ${JSON.stringify({ delta: piece })}\n\n`);
          }
          res.write("data: [DONE]\n\n");
          return res.end();
        } catch (err) {
          const msg = err?.message || String(err);
          res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
          return res.end();
        }
      }
  
      const reply = await runChatTurn(thread, reportContext);
      return res.json({
        message: {
          role: "assistant",
          content: reply,
        },
      });
    } catch (error) {
      const status = error.message?.includes("Send at least one user") ? 400 : 502;
      console.error("Chat error:", error);
      return res.status(status).json({
        message: "Chat request failed.",
        error: error.message || String(error),
      });
    }
  };
  
  module.exports = { postChat };