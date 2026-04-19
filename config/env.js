const dotenv = require("dotenv");

dotenv.config();

module.exports = {
  port: process.env.PORT || 5000,
  googleVisionApiKey: process.env.GOOGLE_VISION_API_KEY || "",
  groqApiKey: process.env.GROQ_API_KEY || "",   // ✅ ADD THIS
};