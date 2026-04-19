const { translateText } = require("../services/translationService");

const SUPPORTED_LANGUAGES = ["Hindi", "Tamil"];

/**
 * POST /translate
 * Body: { text: string, language: "Hindi" | "Tamil" }
 * Response: { translatedText: string }
 */
const translateController = async (req, res) => {
  const { text, language } = req.body;

  // Validate inputs
  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return res.status(400).json({ message: "text is required and must be a non-empty string." });
  }

  if (!language || !SUPPORTED_LANGUAGES.includes(language)) {
    return res.status(400).json({
      message: `language must be one of: ${SUPPORTED_LANGUAGES.join(", ")}.`,
    });
  }

  try {
    const translatedText = await translateText({ text: text.trim(), language });
    return res.status(200).json({ translatedText });
  } catch (err) {
    console.error("[translateController] Translation failed:", err.message);
    return res.status(500).json({ message: "Translation failed. Please try again." });
  }
};

module.exports = { translateController };
