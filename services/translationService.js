const { groq } = require("./groqClient");

const SUPPORTED_LANGUAGES = ["Hindi", "Tamil"];

/**
 * Translate medical text into a target language using Groq LLM.
 * Preserves bullet-point structure, medical accuracy, and English section headers
 * so the frontend parser can still extract sections after translation.
 *
 * @param {string} text - The English medical analysis text
 * @param {string} language - "Hindi" or "Tamil"
 * @returns {Promise<string>} - Translated text
 */
const translateText = async ({ text, language }) => {
  const prompt = `Translate the following medical report content into ${language}.

STRICT RULES:
1. Keep these four section headers EXACTLY in English, word-for-word (do NOT translate them):
   "Summary:", "Abnormal Findings:", "Explanation:", "Suggested Medicines:"
2. Translate ONLY the content that appears under each header.
3. Keep all bullet points (- ) and line breaks exactly as-is.
4. Do not add explanations, notes, or extra text.
5. Keep medical terminology simple and accurate.

TEXT:
${text}`;

  const response = await groq.chat.completions.create({
    model: "llama-3.3-70b-versatile",
    temperature: 0.1,
    messages: [
      {
        role: "system",
        content: `You are a professional medical translator. Translate medical report content into ${language}. You MUST keep these exact English words unchanged: "Summary:", "Abnormal Findings:", "Explanation:", "Suggested Medicines:". Translate only the content under each header. Preserve all bullet points and line breaks.`,
      },
      {
        role: "user",
        content: prompt,
      },
    ],
  });

  return response.choices[0].message.content;
};

module.exports = { translateText };

