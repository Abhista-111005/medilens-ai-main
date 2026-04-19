const twilio = require('twilio');
const env = require('../config/env');

const getToken = (req, res) => {
  try {
    const { identity, room } = req.body;

    if (!identity || !room) {
      return res.status(400).json({ error: "identity and room are required" });
    }

    const accountSid = env.twilioAccountSid || process.env.TWILIO_ACCOUNT_SID;
    const apiKey = env.twilioApiKey || process.env.TWILIO_API_KEY;
    const apiSecret = env.twilioApiSecret || process.env.TWILIO_API_SECRET;

    if (!accountSid || !apiKey || !apiSecret) {
      console.error("Twilio credentials are not configured");
      return res.status(500).json({ error: "Video consultation service is currently unavailable" });
    }

    const AccessToken = twilio.jwt.AccessToken;
    const VideoGrant = AccessToken.VideoGrant;

    const token = new AccessToken(accountSid, apiKey, apiSecret, {
      identity: identity,
    });

    const videoGrant = new VideoGrant({
      room: room,
    });

    token.addGrant(videoGrant);

    res.json({ token: token.toJwt() });
  } catch (error) {
    console.error("Error generating Twilio token:", error);
    res.status(500).json({ error: "Internal server error generating video token" });
  }
};

module.exports = {
  getToken
};
