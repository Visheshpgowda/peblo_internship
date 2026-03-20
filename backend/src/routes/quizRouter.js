const express = require("express");
const { Op } = require("sequelize");
const { ContentChunk, QuizQuestion } = require("../models");
const { generateQuestionsForChunk } = require("../services/quizGenerationService");

const router = express.Router();

router.get("/quiz", async (req, res, next) => {
  try {
    const { topic, difficulty, question_type, limit = 20, offset = 0 } = req.query;

    const where = {};
    if (difficulty) {
      where.difficulty = difficulty;
    }
    if (question_type) {
      where.question_type = question_type;
    }

    const include = [];
    if (topic) {
      include.push({
        model: ContentChunk,
        where: { topic: { [Op.iLike]: `%${topic}%` } },
        attributes: []
      });
    }

    const questions = await QuizQuestion.findAll({
      where,
      include,
      order: [["created_at", "DESC"]],
      limit: Math.min(Number(limit) || 20, 100),
      offset: Number(offset) || 0
    });

    return res.json(
      questions.map((q) => ({
        ...q.toJSON(),
        source_chunk_id: q.chunk_id
      }))
    );
  } catch (error) {
    return next(error);
  }
});

async function handleGenerateQuiz(req, res, next) {
  try {
    const { chunk_id } = req.body;
    if (!chunk_id) {
      return res.status(400).json({ message: "chunk_id is required." });
    }

    const chunk = await ContentChunk.findByPk(chunk_id);
    if (!chunk) {
      return res.status(404).json({ message: "Chunk not found." });
    }

    const questions = await generateQuestionsForChunk(chunk);

    return res.status(201).json({
      chunk_id,
      questions_generated: questions.length,
      questions: questions.map((q) => ({
        ...q.toJSON(),
        source_chunk_id: q.chunk_id
      }))
    });
  } catch (error) {
    return next(error);
  }
}

router.post("/quiz/generate", handleGenerateQuiz);
router.post("/generate-quiz", handleGenerateQuiz);

module.exports = router;
