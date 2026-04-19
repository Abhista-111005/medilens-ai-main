const {
  TextractClient,
  AnalyzeDocumentCommand,
  DetectDocumentTextCommand,
} = require("@aws-sdk/client-textract");

/** Lazily built so missing env errors surface at request time, not import time. */
let textractClient;

function assertAwsEnv() {
  const missing = [];
  if (!process.env.AWS_ACCESS_KEY_ID) missing.push("AWS_ACCESS_KEY_ID");
  if (!process.env.AWS_SECRET_ACCESS_KEY) missing.push("AWS_SECRET_ACCESS_KEY");
  if (!process.env.AWS_REGION) missing.push("AWS_REGION");
  if (missing.length) {
    throw new Error(
      `AWS Textract is not configured. Set environment variables: ${missing.join(", ")}`
    );
  }
}

function getAwsCredentials() {
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY.trim();
  const sessionToken = process.env.AWS_SESSION_TOKEN?.trim();
  const creds = { accessKeyId, secretAccessKey };
  if (sessionToken) creds.sessionToken = sessionToken;
  return creds;
}

function getTextractClient() {
  assertAwsEnv();
  if (!textractClient) {
    textractClient = new TextractClient({
      region: process.env.AWS_REGION.trim(),
      credentials: getAwsCredentials(),
    });
  }
  return textractClient;
}

/** Human-friendly text for common Textract / account failures. */
function explainTextractError(err) {
  const name = err?.name || "TextractError";
  const msg = err?.message || "";

  if (name === "SubscriptionRequiredException") {
    return (
      "AWS refused Textract: this account is not allowed to use Amazon Textract yet. " +
      "In AWS: open Billing and add/confirm a payment method, finish account activation, " +
      "and ensure the account is in good standing. Then retry."
    );
  }

  if (name === "AccessDeniedException") {
    return (
      "AWS denied Textract access. Attach an IAM policy that allows textract:AnalyzeDocument " +
      "and textract:DetectDocumentText to the IAM user/role whose keys you use."
    );
  }

  if (name === "UnsupportedDocumentException" || name === "InvalidParameterException") {
    return (
      "Textract does not accept this file format or the file is corrupted. " +
      "Use PNG, JPEG, or TIFF (or PDF, which we convert to an image first)."
    );
  }

  if (name === "InvalidSignatureException" || name === "SignatureDoesNotMatch") {
    return (
      "AWS rejected the request signature. Check AWS_SECRET_ACCESS_KEY for typos, " +
      "surrounding quotes in .env, or trailing spaces; if you use temporary credentials, set AWS_SESSION_TOKEN."
    );
  }

  return `${name}: ${msg}`.trim();
}

function buildLineTextFromBlocks(blocks) {
  const lines = (blocks || [])
    .filter((b) => b.BlockType === "LINE" && b.Text)
    .sort((a, b) => {
      const topA = a.Geometry?.BoundingBox?.Top ?? 0;
      const topB = b.Geometry?.BoundingBox?.Top ?? 0;
      if (Math.abs(topA - topB) > 0.008) return topA - topB;
      const leftA = a.Geometry?.BoundingBox?.Left ?? 0;
      const leftB = b.Geometry?.BoundingBox?.Left ?? 0;
      return leftA - leftB;
    })
    .map((b) => b.Text.trim());

  return lines.join("\n").trim();
}

/** PNG / JPEG / TIFF magic bytes (single-page image for sync Textract). */
function assertTextractCompatibleImage(buffer) {
  if (!buffer?.length || buffer.length < 3) {
    throw new Error("Document is empty or too small to OCR.");
  }
  const b0 = buffer[0];
  const b1 = buffer[1];
  const b2 = buffer[2];
  const b3 = buffer[3];

  const isPng = b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47;
  // SOI marker only; next segment can be APP0 (E0), APP1 (E1), etc.
  const isJpeg = b0 === 0xff && b1 === 0xd8;
  const isTiffLe = b0 === 0x49 && b1 === 0x49 && b2 === 0x2a && b3 === 0x00;
  const isTiffBe = b0 === 0x4d && b1 === 0x4d && b2 === 0x00 && b3 === 0x2a;

  if (isPng || isJpeg || isTiffLe || isTiffBe) return;

  throw new Error(
    "This image format is not supported for OCR. Textract needs PNG, JPEG, or TIFF bytes " +
      "(e.g. export HEIC/WebP/GIF as JPG or PNG and upload again)."
  );
}

/**
 * OCR via AWS Textract AnalyzeDocument (TABLES + FORMS).
 * @param {Buffer} fileBuffer PNG/JPEG/TIFF bytes (single page).
 * @returns {Promise<string>} LINE blocks joined; empty string if none.
 */
async function extractTextFromTextract(fileBuffer) {
  if (!fileBuffer || !fileBuffer.length) {
    return "";
  }

  assertTextractCompatibleImage(fileBuffer);

  const bytes = new Uint8Array(fileBuffer);
  const client = getTextractClient();

  try {
    const response = await client.send(
      new AnalyzeDocumentCommand({
        Document: { Bytes: bytes },
        FeatureTypes: ["TABLES", "FORMS"],
      })
    );
    return buildLineTextFromBlocks(response.Blocks);
  } catch (analyzeErr) {
    console.error("Textract AnalyzeDocument failed:", analyzeErr);

    // Same account limits apply, but some documents fail AnalyzeDocument yet work on plain text detection.
    const retriable = [
      "UnsupportedDocumentException",
      "InvalidParameterException",
      "BadRequestException",
      "InternalServerError",
      "ThrottlingException",
      "ProvisionedThroughputExceededException",
    ].includes(analyzeErr?.name);

    if (retriable) {
      try {
        const fallback = await client.send(
          new DetectDocumentTextCommand({
            Document: { Bytes: bytes },
          })
        );
        return buildLineTextFromBlocks(fallback.Blocks);
      } catch (detectErr) {
        console.error("Textract DetectDocumentText fallback failed:", detectErr);
        throw new Error(explainTextractError(detectErr));
      }
    }

    throw new Error(explainTextractError(analyzeErr));
  }
}

module.exports = {
  extractTextFromTextract,
};