const Tesseract = require("tesseract.js");
const fs = require("fs");

const extractTextFromImage = async ({ imagePath, imageBuffer }) => {
  try {
    let image;

    if (imageBuffer) {
      image = imageBuffer;
    } else if (imagePath) {
      image = fs.readFileSync(imagePath);
    } else {
      throw new Error("Please provide either imagePath or imageBuffer.");
    }

    const result = await Tesseract.recognize(
      image,
      "eng",
      {
        logger: (m) => console.log(m), // optional progress logs
      }
    );

    return result.data.text;
  } catch (error) {
    console.error("OCR Error:", error);
    throw error;
  }
};

module.exports = {
  extractTextFromImage,
};