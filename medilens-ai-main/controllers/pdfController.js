const PDFDocument = require("pdfkit");

/**
 * POST /generate-pdf
 * Body: { extractedText, aiAnalysis, triage, fileName }
 * Returns: application/pdf stream
 */
const generatePdf = async (req, res) => {
  try {
    const { extractedText, aiAnalysis, triage, fileName } = req.body;

    if (!extractedText && !aiAnalysis) {
      return res.status(400).json({ message: "No analysis data provided." });
    }

    const doc = new PDFDocument({
      size: "A4",
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
      bufferPages: true,
    });

    // Set response headers for PDF download
    const safeName = (fileName || "MediLens_Report")
      .replace(/[^a-zA-Z0-9_\-\.]/g, "_")
      .replace(/\.[^.]+$/, "");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName}_Analysis.pdf"`
    );

    doc.pipe(res);

    // ─── Colours ───────────────────────────────────────────────
    const BRAND      = "#00D4FF";
    const DARK_BG    = "#0A0E1A";
    const CARD_BG    = "#111827";
    const TEXT_PRI   = "#FFFFFF";
    const TEXT_SEC   = "#94A3B8";
    const GREEN      = "#22C55E";
    const RED        = "#EF4444";
    const YELLOW     = "#EAB308";

    const riskColors = {
      LOW:      GREEN,
      MEDIUM:   YELLOW,
      HIGH:     RED,
      CRITICAL: "#DC2626",
    };

    // ─── Helper Functions ──────────────────────────────────────
    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;

    const drawRoundedRect = (x, y, w, h, r, fill) => {
      doc.roundedRect(x, y, w, h, r).fill(fill);
    };

    const drawSectionHeader = (title, color = BRAND) => {
      const y = doc.y;
      doc.roundedRect(doc.page.margins.left, y, pageWidth, 30, 4).fill(color);
      doc.fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(12)
        .text(title, doc.page.margins.left + 12, y + 8, { width: pageWidth - 24 });
      doc.y = y + 42;
    };

    const drawBodyText = (text, indent = 0) => {
      doc.fillColor(TEXT_PRI)
        .font("Helvetica")
        .fontSize(10)
        .text(text || "N/A", doc.page.margins.left + indent, doc.y, {
          width: pageWidth - indent,
          lineGap: 3,
        });
      doc.moveDown(0.5);
    };

    // Check if we need a new page (with enough space for content)
    const ensureSpace = (needed = 80) => {
      if (doc.y + needed > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
        // Draw dark background on the new page
        doc.rect(0, 0, doc.page.width, doc.page.height).fill(DARK_BG);
        doc.y = doc.page.margins.top;
      }
    };

    // ─── Page Background ───────────────────────────────────────
    doc.rect(0, 0, doc.page.width, doc.page.height).fill(DARK_BG);

    // ─── Header / Title ────────────────────────────────────────
    doc.fillColor(BRAND)
      .font("Helvetica-Bold")
      .fontSize(24)
      .text("MediLens AI", doc.page.margins.left, 50, { align: "left" });

    doc.fillColor(TEXT_SEC)
      .font("Helvetica")
      .fontSize(10)
      .text("Medical Document Analysis Report", doc.page.margins.left, 78);

    // Date
    const dateStr = new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    doc.fillColor(TEXT_SEC)
      .fontSize(9)
      .text(dateStr, doc.page.margins.left, 94);

    // File name
    if (fileName) {
      doc.fillColor(TEXT_SEC)
        .fontSize(9)
        .text(`Source: ${fileName}`, doc.page.margins.left, 108);
    }

    // Divider line
    doc.moveTo(doc.page.margins.left, 126)
      .lineTo(doc.page.width - doc.page.margins.right, 126)
      .strokeColor(BRAND)
      .lineWidth(0.5)
      .stroke();

    doc.y = 140;

    // ─── Risk Level Banner ─────────────────────────────────────
    if (triage) {
      const riskLevel = (triage.riskLevel || "LOW").toUpperCase();
      const riskColor = riskColors[riskLevel] || GREEN;

      drawRoundedRect(
        doc.page.margins.left, doc.y,
        pageWidth, 44,
        6, riskColor
      );

      doc.fillColor("#FFFFFF")
        .font("Helvetica-Bold")
        .fontSize(14)
        .text(
          `Risk Level: ${riskLevel}`,
          doc.page.margins.left + 14,
          doc.y - 44 + 8
        );

      doc.fillColor("#FFFFFF")
        .font("Helvetica")
        .fontSize(10)
        .text(
          `Severity Score: ${triage.severityScore || "N/A"}`,
          doc.page.margins.left + 14,
          doc.y - 44 + 26
        );

      doc.y += 12;
    }

    // ─── Extracted Text ────────────────────────────────────────
    ensureSpace(100);
    drawSectionHeader("Extracted Text");
    drawBodyText(extractedText || "No extracted text available.");
    doc.moveDown(0.5);

    // ─── AI Analysis ───────────────────────────────────────────
    ensureSpace(100);
    drawSectionHeader("AI Analysis", "#7B61FF");

    // Parse AI analysis sections
    const parsedSections = parseAiAnalysis(aiAnalysis || "");

    if (parsedSections.summary) {
      ensureSpace(60);
      doc.fillColor(BRAND).font("Helvetica-Bold").fontSize(10).text("Summary", doc.page.margins.left, doc.y);
      doc.moveDown(0.3);
      drawBodyText(parsedSections.summary);
      doc.moveDown(0.3);
    }

    if (parsedSections.alerts) {
      ensureSpace(60);
      doc.fillColor(RED).font("Helvetica-Bold").fontSize(10).text("Abnormal Findings", doc.page.margins.left, doc.y);
      doc.moveDown(0.3);
      drawBodyText(parsedSections.alerts);
      doc.moveDown(0.3);
    }

    if (parsedSections.suggestions) {
      ensureSpace(60);
      doc.fillColor(TEXT_SEC).font("Helvetica-Bold").fontSize(10).text("Explanation", doc.page.margins.left, doc.y);
      doc.moveDown(0.3);
      drawBodyText(parsedSections.suggestions);
      doc.moveDown(0.3);
    }

    if (parsedSections.medicines) {
      ensureSpace(60);
      doc.fillColor(GREEN).font("Helvetica-Bold").fontSize(10).text("Suggested Medicines", doc.page.margins.left, doc.y);
      doc.moveDown(0.3);
      drawBodyText(parsedSections.medicines);
      doc.moveDown(0.3);
    }

    // If nothing parsed, dump raw text
    if (!parsedSections.summary && !parsedSections.alerts && !parsedSections.suggestions && !parsedSections.medicines) {
      drawBodyText(aiAnalysis || "No analysis available.");
    }

    // ─── Triage Details ────────────────────────────────────────
    if (triage) {
      ensureSpace(100);
      drawSectionHeader("Triage Details", "#F59E0B");

      if (triage.issues && triage.issues.length > 0) {
        doc.fillColor(RED).font("Helvetica-Bold").fontSize(10)
          .text("Detected Issues:", doc.page.margins.left, doc.y);
        doc.moveDown(0.3);
        triage.issues.forEach((issue, i) => {
          ensureSpace(30);
          doc.fillColor(TEXT_PRI).font("Helvetica").fontSize(10)
            .text(`  •  ${issue}`, doc.page.margins.left + 10, doc.y, {
              width: pageWidth - 20, lineGap: 2,
            });
          doc.moveDown(0.2);
        });
        doc.moveDown(0.5);
      }

      if (triage.actions && triage.actions.length > 0) {
        ensureSpace(40);
        doc.fillColor(GREEN).font("Helvetica-Bold").fontSize(10)
          .text("Recommended Actions:", doc.page.margins.left, doc.y);
        doc.moveDown(0.3);
        triage.actions.forEach((action, i) => {
          ensureSpace(30);
          doc.fillColor(TEXT_PRI).font("Helvetica").fontSize(10)
            .text(`  •  ${action}`, doc.page.margins.left + 10, doc.y, {
              width: pageWidth - 20, lineGap: 2,
            });
          doc.moveDown(0.2);
        });
      }
    }

    // ─── Footer ────────────────────────────────────────────────
    const pages = doc.bufferedPageRange();
    for (let i = pages.start; i < pages.start + pages.count; i++) {
      doc.switchToPage(i);

      // Re-draw background on additional pages
      if (i > 0) {
        // background is already drawn on first page, but additional pages need it
      }

      doc.fillColor(TEXT_SEC)
        .font("Helvetica")
        .fontSize(8)
        .text(
          "Generated by MediLens AI — For informational purposes only. Not a substitute for professional medical advice.",
          doc.page.margins.left,
          doc.page.height - 35,
          { width: pageWidth, align: "center" }
        );

      doc.fillColor(TEXT_SEC)
        .fontSize(8)
        .text(
          `Page ${i + 1} of ${pages.count}`,
          doc.page.margins.left,
          doc.page.height - 25,
          { width: pageWidth, align: "right" }
        );
    }

    doc.end();
  } catch (error) {
    console.error("PDF generation error:", error.message);
    if (!res.headersSent) {
      res.status(500).json({ message: "Failed to generate PDF", error: error.message });
    }
  }
};

// ─── AI text parser (mirrors frontend logic) ───────────────
function parseAiAnalysis(text) {
  if (!text) return { summary: "", alerts: "", suggestions: "", medicines: "" };

  const strip = (s) =>
    s
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu, "")
      .replace(/🧠|⚠️|🧾|⚕️|💊|🩺/g, "")
      .trim();

  // Old emoji format
  if (text.includes("🧠") || text.includes("⚠️") || text.includes("🧾")) {
    const s = text.match(/🧠\s*Simple Summary:([\s\S]*?)(?:⚠️\s*Abnormal Findings:|🧾\s*Explanation:|$)/);
    const a = text.match(/⚠️\s*Abnormal Findings:([\s\S]*?)(?:🧾\s*Explanation:|$)/);
    const g = text.match(/🧾\s*Explanation:([\s\S]*?)$/);
    return {
      summary: strip(s ? s[1] : ""),
      alerts: strip(a ? a[1] : ""),
      suggestions: strip(g ? g[1] : ""),
      medicines: "",
    };
  }

  // New clean format
  const sm = text.match(/Summary:([\s\S]*?)(?:Abnormal Findings:|Explanation:|Suggested Medicines:|$)/i);
  const am = text.match(/Abnormal Findings:([\s\S]*?)(?:Explanation:|Suggested Medicines:|$)/i);
  const gm = text.match(/Explanation:([\s\S]*?)(?:Suggested Medicines:|$)/i);
  const mm = text.match(/Suggested Medicines:([\s\S]*?)$/i);

  if (sm || am || gm || mm) {
    return {
      summary: sm ? sm[1].trim() : "",
      alerts: am ? am[1].trim() : "",
      suggestions: gm ? gm[1].trim() : "",
      medicines: mm ? mm[1].trim() : "",
    };
  }

  return { summary: strip(text), alerts: "", suggestions: "", medicines: "" };
}

module.exports = { generatePdf };
