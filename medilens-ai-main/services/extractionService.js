const { callGroqWithRetry, truncateForGroq } = require("./groqClient");

/**
 * Uses Groq LLM in JSON mode to extract structured data from raw OCR text.
 * The model will accurately parse patient info, doctor info, tests (with normal ranges), and remarks.
 *
 * @param {string} rawText The raw text from PDF or Textract
 * @returns {Promise<Object>} A highly structured JSON object representing the medical report
 */
const extractStructuredData = async (rawText) => {
  // Guard: if text is empty or too short, return a minimal valid structure
  if (!rawText || rawText.trim().length < 10) {
    console.warn("extractStructuredData: text is empty or too short, returning empty structure");
    return {
      patient: {},
      doctor: {},
      tests: [],
      remarks: "No readable text could be extracted from the uploaded document.",
    };
  }

  // Truncate very long OCR text to stay within Groq free-tier token limits
  const safeText = truncateForGroq(rawText);

  try {
    const prompt = `
Extract the medical report details from the provided raw OCR text and return them strictly in JSON format. Do not include any explanations or markdown formatting outside the JSON object.

The JSON MUST conform exactly to the following schema:
{
  "patient": {
    "name": "string (or null if not found)",
    "age": "string (or null if not found)",
    "gender": "string (or null if not found)"
  },
  "doctor": {
    "name": "string (or null if not found)",
    "hospital": "string (or null if not found)"
  },
  "tests": [
    {
      "name": "string (test name)",
      "value": "number or string (test result value)",
      "unit": "string (e.g., mg/dL, /cumm)",
      "normalRange": "string (e.g., 13-17 or <200)"
    }
  ],
  "remarks": "string (any overall remarks, impressions, or diagnoses found at the bottom of the report. Keep brief.)"
}

RAW OCR TEXT:
${safeText}
`;

    const response = await callGroqWithRetry({
      model: "llama-3.3-70b-versatile",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "You are a highly precise data extraction system. You extract structured medical report data into JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.choices?.[0]?.message?.content;
    if (!content) {
      throw new Error("Groq returned an empty response — the model may be overloaded. Please retry.");
    }

    let structuredJson;
    try {
      structuredJson = JSON.parse(content);
    } catch (parseErr) {
      console.error("Groq returned invalid JSON:", content.slice(0, 300));
      throw new Error("AI returned malformed data. Please retry the analysis.");
    }

    // Ensure standard shape even if the LLM hallucinated
    if (!structuredJson.patient) structuredJson.patient = {};
    if (!structuredJson.doctor) structuredJson.doctor = {};
    if (!structuredJson.tests || !Array.isArray(structuredJson.tests)) structuredJson.tests = [];
    if (!structuredJson.remarks) structuredJson.remarks = "";

    return structuredJson;
  } catch (error) {
    console.error("Groq JSON Extraction Error — status:", error?.status, "message:", error?.message);
    if (error?.error) console.error("Groq raw error body:", JSON.stringify(error.error));

    // If it's already one of our own rethrown errors, pass it through
    if (error?.message?.startsWith("Groq returned") || error?.message?.startsWith("AI returned")) {
      throw error;
    }

    const status = error?.status;
    if (status === 401) {
      throw new Error("Groq API key is invalid or expired. Check GROQ_API_KEY in .env.");
    }
    if (status === 429) {
      throw new Error("Groq API rate limit reached even after retries. Please wait 60 seconds and try again.");
    }
    if (status === 404) {
      throw new Error("The AI model 'llama-3.3-70b-versatile' is unavailable. Please retry in a moment.");
    }
    if (status === 503 || status === 500) {
      throw new Error("Groq service is temporarily unavailable. Please retry in a moment.");
    }

    const detail = error?.message || String(error);
    throw new Error(`Failed to extract structured data: ${detail}`);
  }
};

module.exports = { extractStructuredData };
