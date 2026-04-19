const express = require("express");
const multer = require("multer");
const { analyzeImage } = require("../controllers/analyzeController");

const router = express.Router();

// Local disk storage
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB limit
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, and PDF files are allowed."));
    }
  },
});

// No auth required — direct upload and analysis
router.post("/analyze", upload.single("file"), analyzeImage);

router.get("/analyze", (req, res) => {
  res.send("Analyze endpoint active. Use POST /analyze to upload a file.");
});

console.log("Analyze route loaded");
module.exports = router;
