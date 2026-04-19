const { getStats } = require("../data/reportStore");

const getDashboardStats = async (req, res) => {
  try {
    const stats = await getStats();
    return res.status(200).json(stats);
  } catch (error) {
    console.error("Error fetching stats:", error.message);
    return res.status(500).json({
      message: "Failed to fetch stats",
      error: error.message,
    });
  }
};

module.exports = { getDashboardStats };
