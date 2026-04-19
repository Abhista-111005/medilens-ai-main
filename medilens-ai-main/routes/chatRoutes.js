const express = require("express");
const { postChat } = require("../controllers/chatController");

const router = express.Router();

router.get("/chat", (req, res) => {
  res.json({ ok: true, hint: "Use POST /chat with JSON body { messages: [...] }." });
});

router.post("/chat", postChat);

module.exports = router;
