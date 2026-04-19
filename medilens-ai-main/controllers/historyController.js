const { getReports } = require("../data/reportStore");

const getReportHistory = async (req, res) => {
  try {
    const reports = await getReports();
    return res.status(200).json({
      message: "Reports fetched successfully",
      data: reports,
    });
  } catch (error) {
    console.error("Error fetching reports:", error.message);
    return res.status(500).json({
      message: "Failed to fetch reports",
      error: error.message,
    });
  }
};

module.exports = {
  getReportHistory,
};
