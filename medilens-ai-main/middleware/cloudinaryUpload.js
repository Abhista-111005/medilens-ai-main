const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("../config/cloudinary");

const storage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => {
    const isPdf = file.mimetype === "application/pdf";
    return {
      folder: "medilens/reports",
      resource_type: isPdf ? "raw" : "image",
      // Keep original filename for reference
      public_id: `${Date.now()}-${file.originalname.replace(/\s+/g, "_")}`,
      // For images: auto quality
      ...(isPdf ? {} : { quality: "auto", fetch_format: "auto" }),
    };
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (req, file, cb) => {
    const allowed = ["image/jpeg", "image/png", "image/jpg", "application/pdf"];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, and PDF files are allowed."));
    }
  },
});

module.exports = upload;
