/**
 * pdfRasterizeService.js
 *
 * Two strategies for extracting content from a PDF:
 *  1. extractTextFromPdf  — directly extracts embedded text via pdf-parse (works for all digital PDFs)
 *  2. pdfFirstPageToPngBuffer — rasterizes page 1 to a PNG buffer (for scanned PDFs, needs ImageMagick)
 */

const fs = require("fs");
const os = require("os");
const path = require("path");

// pdf-parse v1 — stable default-export API
const pdfParse = require("pdf-parse");

// ── Lazy-load pdf2pic (needs ImageMagick / GraphicsMagick on the OS) ─────────
let fromPath;
try {
  fromPath = require("pdf2pic").fromPath;
} catch (_) {
  fromPath = null;
}

// ─────────────────────────────────────────────────────────────────────────────

const makeTempDir = async () =>
  fs.promises.mkdtemp(path.join(os.tmpdir(), "medilens-pdf-"));

const cleanupIfExists = async (targetPath) => {
  if (!targetPath) return;
  try {
    await fs.promises.rm(targetPath, { recursive: true, force: true });
  } catch (_) {
    // Non-fatal
  }
};

/**
 * Directly extract embedded text from a PDF using pdf-parse.
 * Works for all digital/selectable-text PDFs. Returns empty string for scanned images.
 */
async function extractTextFromPdf(pdfPath) {
  try {
    const fileBuffer = await fs.promises.readFile(pdfPath);
    console.log("pdf-parse: reading file, buffer size:", fileBuffer.length, "bytes");

    const parsed = await pdfParse(fileBuffer);
    const text = (parsed?.text || "").trim();
    console.log("pdf-parse: extracted", text.length, "chars,", parsed?.numpages || "?", "pages");
    return text;
  } catch (err) {
    console.error("pdf-parse: extraction failed:", err.message);
    // Return empty string (not throw) so the controller can fall back to OCR
    return "";
  }
}

/**
 * Rasterize the first page of a PDF to a PNG buffer.
 * Requires ImageMagick or GraphicsMagick installed on the OS.
 * Throws if the binaries are not found.
 */
async function pdfFirstPageToPngBuffer(pdfPath) {
  if (typeof fromPath !== "function") {
    throw new Error(
      "pdf2pic is not available. ImageMagick/GraphicsMagick may not be installed on this server."
    );
  }

  const outputDir = await makeTempDir();
  try {
    const converter = fromPath(pdfPath, {
      density: 180,
      saveFilename: "page-1",
      savePath: outputDir,
      format: "png",
      width: 1800,
      height: 2400,
    });

    const result = await converter(1, { responseType: "image" });
    const imagePath = result?.path;
    if (!imagePath) {
      throw new Error("Rasterized image path not returned by converter.");
    }

    return await fs.promises.readFile(imagePath);
  } catch (error) {
    throw new Error(
      `Failed to rasterize PDF first page: ${error.message || String(error)}`
    );
  } finally {
    await cleanupIfExists(outputDir);
  }
}

module.exports = {
  pdfFirstPageToPngBuffer,
  extractTextFromPdf,
};
