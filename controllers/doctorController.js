const doctorService = require('../services/doctorService');

const getDoctorsByTriage = (req, res) => {
  try {
    const { issues, riskLevel } = req.body;

    if (!riskLevel) {
      return res.status(400).json({ error: "riskLevel is required" });
    }

    if (riskLevel.toUpperCase() === "LOW") {
      return res.json([]);
    }

    const specialty = doctorService.getDoctorType(issues);
    const recommendedDoctors = doctorService.getDoctorsBySpecialty(specialty);

    // If no exact match, fallback to General Physician
    if (recommendedDoctors.length === 0) {
      return res.json(doctorService.getDoctorsBySpecialty("General Physician"));
    }

    return res.json(recommendedDoctors);
  } catch (error) {
    console.error("Error in getDoctorsByTriage:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

module.exports = {
  getDoctorsByTriage
};
