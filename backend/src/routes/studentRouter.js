const express = require("express");
const { StudentAnswer, QuizQuestion } = require("../models");
const { adjustDifficulty, recommendedByAccuracy } = require("../services/adaptiveService");

const router = express.Router();

router.post("/submit-answer", async (req, res, next) => {
  try {
    const { student_id, question_id, selected_answer } = req.body;

    if (!student_id || !question_id || !selected_answer) {
      return res.status(400).json({
        message: "student_id, question_id, and selected_answer are required."
      });
    }

    const question = await QuizQuestion.findByPk(question_id);
    if (!question) {
      return res.status(404).json({ message: "Question not found." });
    }

    const isCorrect =
      String(selected_answer).trim().toLowerCase() ===
      String(question.correct_answer).trim().toLowerCase();

    const answer = await StudentAnswer.create({
      student_id,
      question_id,
      selected_answer,
      is_correct: isCorrect
    });

    const nextDifficulty = adjustDifficulty(question.difficulty, isCorrect);

    return res.json({
      answer_id: answer.id,
      student_id,
      question_id,
      selected_answer,
      is_correct: isCorrect,
      correct_answer: question.correct_answer,
      next_difficulty: nextDifficulty,
      message: isCorrect ? "Correct! Well done." : "Incorrect. Keep practicing!"
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/students/:student_id/performance", async (req, res, next) => {
  try {
    const { student_id } = req.params;

    const answers = await StudentAnswer.findAll({
      where: { student_id },
      order: [["answered_at", "DESC"]]
    });

    if (!answers.length) {
      return res.status(404).json({ message: "No answer history found for student." });
    }

    const total_answered = answers.length;
    const total_correct = answers.filter((a) => a.is_correct).length;
    const accuracy = total_correct / total_answered;

    return res.json({
      student_id,
      total_answered,
      total_correct,
      accuracy_percent: Number((accuracy * 100).toFixed(2)),
      recommended_difficulty: recommendedByAccuracy(accuracy)
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
