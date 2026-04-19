const fs = require("fs");
const path = require("path");
const {
  pdfFirstPageToPngBuffer,
  extractTextFromPdf,
} = require("../services/pdfRasterizeService");
const { extractTextFromTextract } = require("../services/textractService");
const { analyzeMedicalText } = require("../services/aiService");
const { addReport } = require("../data/reportStore");
const { triageReport } = require("../services/triageService");
const { extractStructuredData } = require("../services/extractionService");

const analyzeImage = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      message: "No file uploaded. Please use the field name 'file'.",
    });
  }

  try {
    const fileName = req.file.originalname;
    console.log("Starting OCR on:", fileName);

    const mimeType = (req.file.mimetype || "").toLowerCase();
    const fileExt = path.extname(fileName).toLowerCase();
    const isPdf = mimeType === "application/pdf" || fileExt === ".pdf";
    const isImage = mimeType.startsWith("image/");

    let buffer;
    let extractedTextFromPdf = "";

    if (isPdf) {
      // ── Strategy 1: Direct text extraction (works for all digital/selectable-text PDFs)
      try {
        extractedTextFromPdf = await extractTextFromPdf(req.file.path);
        console.log("pdf-parse extracted text length:", extractedTextFromPdf?.length || 0);
      } catch (parseErr) {
        console.warn("pdf-parse failed:", parseErr.message);
      }

      // ── Strategy 2: Rasterize page 1 → Textract OCR (scanned/image-based PDFs)
      if (!extractedTextFromPdf?.trim()) {
        console.log("pdf-parse yielded no text. Attempting rasterize → OCR...");
        if (typeof pdfFirstPageToPngBuffer !== "function") {
          return res.status(500).json({
            message:
              "This PDF appears to be scanned (no embedded text) and the image-OCR service is not available. " +
              "Please upload a PNG or JPEG of the report instead.",
          });
        }
        try {
          buffer = await pdfFirstPageToPngBuffer(req.file.path);
        } catch (rasterErr) {
          console.error("PDF rasterize failed:", rasterErr.message);
          return res.status(422).json({
            message:
              "Could not read this PDF for OCR. The file may be scanned, corrupt, or encrypted. " +
              "Try uploading a PNG or JPEG of the report.",
            error: rasterErr.message,
          });
        }
      }

      if (!buffer?.length && !extractedTextFromPdf?.trim()) {
        return res.status(422).json({
          message:
            "Could not extract any text from this PDF. Try uploading a PNG or JPEG of the report page.",
        });
      }

    } else if (isImage) {
      buffer = fs.readFileSync(req.file.path);
    } else {
      return res.status(422).json({
        message: "Unsupported file type. Please upload a PDF or image.",
      });
    }

    let extractedText = extractedTextFromPdf || "";
    if (!extractedText) {
      try {
        console.log("Sending buffer to Textract, buffer length:", buffer?.length || 0);
        extractedText = await extractTextFromTextract(buffer);
      } catch (ocrErr) {
        const detail = ocrErr.message || String(ocrErr);
        console.error("Textract OCR failed:", detail);
        return res.status(502).json({
          message: detail,
          error: detail,
        });
      }
    }

    if (extractedText == null) {
      extractedText = "";
    }
    console.log("OCR complete. Raw text length:", extractedText.length);
    if (extractedText.length > 0) {
      console.log("First 200 chars of extracted text:", extractedText.substring(0, 200));
    }

    // Step 2: Extract Structured JSON
    console.log("Starting structured data extraction via LLM...");
    let structuredData;
    try {
      structuredData = await extractStructuredData(extractedText);
      console.log("Structured data extracted successfully.");
    } catch (extractErr) {
      const detail = extractErr.message || String(extractErr);
      console.error("Structured extraction failed:", detail);
      return res.status(502).json({
        message: detail,
        error: detail,
      });
    }

    // Step 3: Triage using structured JSON
    const triageResult = triageReport(structuredData);
    const { riskLevel, severityScore, issues, actions } = triageResult;

    // Brief pause between Groq calls to respect free-tier rate limits
    const { sleep } = require("../services/groqClient");
    await sleep(2000);

    // Step 4: AI Analysis using structured JSON
    const aiAnalysis = await analyzeMedicalText(structuredData);
    const trimmedAnalysis = aiAnalysis.trim();

    // Step 5: Respond immediately
    res.json({
      message: "Analysis completed",
      extractedText,         // Keep raw text for UI if needed
      structuredData,        // Send structured JSON (patient, doctor, tests)
      aiAnalysis: trimmedAnalysis,
      triage: { riskLevel, severityScore, issues, actions },
    });

    // Step 6: Save to Firestore in background
    const firestoreReport = {
      userId: "demoUser123",
      fileName,
      extractedText,
      structuredData, // Save structured data to DB too
      aiAnalysis: trimmedAnalysis,
      riskLevel,
      severityScore,
      issues,
      actions,
      createdAt: new Date().toISOString(),
    };

    addReport(firestoreReport)
      .then((result) => {
        if (result?.duplicate) console.log("Duplicate — not re-saved to Firestore.");
        else console.log("Firestore save OK:", result?.id);
      })
      .catch((err) => console.error("Firestore save failed (non-critical):", err.message));

  } catch (error) {
    console.error("analyzeImage error:", error.message);
    const detail = error?.message || String(error);
    return res.status(500).json({
      message: detail || "Failed to analyze image",
      error: detail,
    });
  }
};

module.exports = { analyzeImage };
