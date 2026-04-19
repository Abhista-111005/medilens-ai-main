const Groq = require("groq-sdk");

/**
 * Lazily build the Groq client so the API key is always read from
 * process.env at call time — updating .env + restarting picks up the
 * new key without any module-cache issues.
 */
function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY || "";
  if (!apiKey) throw new Error("GROQ_API_KEY is not set in .env");
  return new Groq({ apiKey });
}

/** Convenience singleton-style accessor (same key for the process lifetime). */
const groq = getGroqClient();

/**
 * Helper: sleep for a given number of milliseconds.
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Call Groq with automatic retry + exponential backoff on 429 / 503 errors.
 *
 * @param {Object} params  – the full params object for groq.chat.completions.create()
 * @param {number} [maxRetries=3]  – how many times to retry on rate-limit
 * @returns {Promise<Object>}  – the Groq chat completion response
 */
async function callGroqWithRetry(params, maxRetries = 3) {
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await groq.chat.completions.create(params);
    } catch (err) {
      const status = err?.status;
      const isRetriable = status === 429 || status === 503;

      if (isRetriable && attempt < maxRetries) {
        // Groq often returns a Retry-After header (in seconds)
        const retryAfterSec =
          Number(err?.headers?.["retry-after"]) ||
          Number(err?.response?.headers?.["retry-after"]) ||
          0;
        const backoffMs = retryAfterSec > 0
          ? retryAfterSec * 1000
          : Math.min(2000 * Math.pow(2, attempt), 30000); // 2s → 4s → 8s, max 30s

        console.warn(
          `Groq ${status} on attempt ${attempt + 1}/${maxRetries + 1}. ` +
          `Retrying in ${(backoffMs / 1000).toFixed(1)}s...`
        );
        await sleep(backoffMs);
        continue;
      }

      // Not retriable or out of retries — rethrow
      throw err;
    }
  }
}

/**
 * Truncate text to a safe token budget.
 * Groq free-tier often caps at ~6 000 tokens/min for large models.
 * ~4 chars ≈ 1 token, so 12 000 chars ≈ 3 000 tokens of input — safe margin.
 */
function truncateForGroq(text, maxChars = 12000) {
  if (!text || text.length <= maxChars) return text;
  console.warn(`Truncating input text from ${text.length} to ${maxChars} chars to stay within token limits.`);
  return text.slice(0, maxChars) + "\n\n[... text truncated for token limit ...]";
}

module.exports = { groq, callGroqWithRetry, truncateForGroq, sleep };