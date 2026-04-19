const express = require("express");
const { getReportHistory } = require("../controllers/historyController");
const { getDashboardStats } = require("../controllers/statsController");

const router = express.Router();

router.get("/history", getReportHistory);
router.get("/stats", getDashboardStats);

module.exports = router;
