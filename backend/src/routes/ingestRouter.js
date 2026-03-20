const express = require("express");
const multer = require("multer");
const { Source, ContentChunk } = require("../models");
const { extractTextFromPdfBuffer } = require("../services/pdfIngestionService");
const { splitIntoChunks } = require("../services/chunkingService");
const { generateQuestionsForChunk } = require("../services/quizGenerationService");

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get("/sources", async (_req, res, next) => {
  try {
    const sources = await Source.findAll({ order: [["uploaded_at", "DESC"]] });
    return res.json(sources);
  } catch (error) {
    return next(error);
  }
});

router.get("/sources/:source_id/chunks", async (req, res, next) => {
  try {
    const { source_id } = req.params;
    const chunks = await ContentChunk.findAll({
      where: { source_id },
      order: [["chunk_index", "ASC"]]
    });

    return res.json(
      chunks.map((chunk) => ({
        source_id,
        chunk_id: chunk.id,
        chunk_index: chunk.chunk_index,
        topic: chunk.topic,
        text: chunk.chunk_text
      }))
    );
  } catch (error) {
    return next(error);
  }
});

router.post("/ingest", upload.single("file"), async (req, res, next) => {
  try {
    const { title, subject, grade, topic } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "PDF file is required." });
    }

    if (!title || !subject || !grade) {
      return res.status(400).json({ message: "title, subject, and grade are required." });
    }

    const text = await extractTextFromPdfBuffer(req.file.buffer);
    const chunks = splitIntoChunks(text);

    if (!chunks.length) {
      return res.status(422).json({ message: "No chunks could be produced from PDF text." });
    }

    const source = await Source.create({
      title,
      subject,
      grade: Number(grade)
    });

    let generatedQuestions = 0;

    for (const chunk of chunks) {
      const createdChunk = await ContentChunk.create({
        source_id: source.id,
        chunk_text: chunk.text,
        chunk_index: chunk.chunk_index,
        topic: topic || null
      });

      const questions = await generateQuestionsForChunk(createdChunk);
      generatedQuestions += questions.length;
    }

    return res.status(201).json({
      source_id: source.id,
      title: source.title,
      chunks_created: chunks.length,
      questions_generated: generatedQuestions,
      message: "PDF ingested and quiz questions generated successfully."
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
