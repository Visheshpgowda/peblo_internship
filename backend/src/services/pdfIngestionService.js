const pdfParse = require("pdf-parse");

function cleanText(raw) {
  return raw
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\n]/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

async function extractTextFromPdfBuffer(fileBuffer) {
  const result = await pdfParse(fileBuffer);
  const cleaned = cleanText(result.text || "");
  if (!cleaned) {
    throw new Error("No extractable text found in uploaded PDF.");
  }
  return cleaned;
}

module.exports = {
  extractTextFromPdfBuffer
};
