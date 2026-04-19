const { callGroqWithRetry } = require("./groqClient");

const analyzeMedicalText = async (structuredData) => {
  try {
    // Convert the structured data to a clean JSON string for the prompt
    const dataString = JSON.stringify(structuredData, null, 2);

    const response = await callGroqWithRetry({
      model: "llama-3.3-70b-versatile",
      temperature: 0.3,
      max_tokens: 2048,
      messages: [
        {
          role: "system",
          content: `
You are a knowledgeable medical assistant that explains medical report findings in clear, detailed, patient-friendly language.

CORE RULES:
- Do NOT diagnose the patient or say they "have" a disease
- Do NOT prescribe medication — only list medicines already mentioned in the report data
- Do NOT calculate a risk level or urgency score
- Only explain findings present in the provided JSON data; if something is not mentioned, say "Not mentioned in report"
- Use simple, non-alarming language that a non-medical person can understand
- Be THOROUGH and DETAILED — cover every test, measurement, and finding in the structured data
- For each abnormal value, explain what the test measures and why the value may be significant
- For each normal value, briefly confirm it is within range
- Mention patient details (name, age, gender) and doctor details (name, hospital) if present in the data

FORMATTING:
- Use clear bullet points under each section
- Each bullet should be a complete, informative sentence
- Aim for at least 3-5 bullets per section (more if the report has many findings)
`,
        },
        {
          role: "user",
          content: `
Analyze the following structured medical report data in full detail. Cover every test result, measurement, and observation provided in the JSON. Use the exact format below — do not add or remove section headers.

FORMAT:

Summary:
- (Patient overview: name, age, gender if available, and a plain-language summary of overall health picture based on the data)
- (List key highlights of what the report covers)
- (Note any patterns across findings)

Abnormal Findings:
- (For each abnormal value: name the test, state the patient's value, state the normal range, explain in simple terms what this means)
- (Include even mildly abnormal values)
- (If no abnormal findings, write "All values are within normal limits")

Explanation:
- (Explain what each major test or panel measures and why doctors order it)
- (Connect related findings together — e.g., if TSH is high and T4 is low, explain how they relate)
- (Explain any medical terms in plain language)
- (Mention what lifestyle or follow-up actions are commonly associated with these findings — do NOT prescribe, just inform)

Suggested Medicines:
- (List ONLY medicines explicitly mentioned in the remarks or anywhere in the report with their dosage and frequency as written)
- (If no medicines are mentioned, write "No medicines mentioned in this report")

STRUCTURED REPORT DATA:
${dataString}
`,
        },
      ],
    });

    return response.choices[0].message.content;
  } catch (error) {
    console.error("Groq AI Service Error — status:", error?.status, "message:", error?.message);
    const detail = error?.message || String(error);
    throw new Error(`Failed to generate AI analysis: ${detail}`);
  }
};

module.exports = { analyzeMedicalText };