const express = require("express");
const { generatePdf } = require("../controllers/pdfController");

const router = express.Router();

// POST /generate-pdf — accepts analysis data, returns PDF stream
router.post("/generate-pdf", generatePdf);

console.log("PDF route loaded");
module.exports = router;
