const OpenAI = require("openai");
const { OPENAI_API_KEY, OPENAI_MODEL } = require("../config/env");
const { QuizQuestion } = require("../models");

const client = new OpenAI({ apiKey: OPENAI_API_KEY });

const SYSTEM_PROMPT = [
  "You are an educational content generator.",
  "Generate exactly 3 quiz questions from the provided chunk:",
  "1 MCQ (4 options), 1 TRUE_FALSE, 1 FILL_BLANK.",
  "Return ONLY JSON in this format:",
  "{\"questions\":[{\"question\":\"...\",\"type\":\"MCQ|TRUE_FALSE|FILL_BLANK\",\"options\":[\"...\"],\"answer\":\"...\",\"difficulty\":\"easy|medium|hard\"}]}",
  "No markdown, no extra text."
].join(" ");

function normalizeQuestionType(type) {
  const t = String(type || "").toUpperCase();
  if (["MCQ", "TRUE_FALSE", "FILL_BLANK"].includes(t)) {
    return t;
  }
  return null;
}

function normalizeDifficulty(diff) {
  const d = String(diff || "easy").toLowerCase();
  if (["easy", "medium", "hard"].includes(d)) {
    return d;
  }
  return "easy";
}

function normalizeText(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, " ");
}

function buildQuestionFingerprint({ question_text, question_type, options, correct_answer }) {
  const optionsNormalized = Array.isArray(options)
    ? options.map((o) => normalizeText(o).toLowerCase()).sort().join("|")
    : "";

  return [
    normalizeText(question_text).toLowerCase(),
    String(question_type || "").toUpperCase(),
    optionsNormalized,
    normalizeText(correct_answer).toLowerCase()
  ].join("::");
}

function isQuestionValid({ question_type, question_text, options, correct_answer }) {
  if (!question_text || !correct_answer || !question_type) {
    return false;
  }

  if (question_type === "MCQ") {
    if (!Array.isArray(options) || options.length !== 4) {
      return false;
    }
  }

  if (question_type === "TRUE_FALSE") {
    if (!Array.isArray(options) || options.length < 2) {
      return false;
    }
  }

  return true;
}

async function generateQuestionsForChunk(chunk) {
  const response = await client.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: 0.7,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: `Source chunk ID: ${chunk.id}\n\nText:\n${chunk.chunk_text}`
      }
    ]
  });

  const raw = response.choices?.[0]?.message?.content || "{}";
  let parsed;

  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error("OpenAI returned invalid JSON.");
  }

  const items = Array.isArray(parsed) ? parsed : parsed.questions;
  if (!Array.isArray(items)) {
    throw new Error("OpenAI response did not include a questions array.");
  }

  const created = [];
  const localFingerprints = new Set();

  for (const item of items) {
    const question_type = normalizeQuestionType(item.type);
    if (!question_type) {
      continue;
    }

    const questionPayload = {
      question_text: normalizeText(item.question),
      question_type,
      options: Array.isArray(item.options) ? item.options : [],
      correct_answer: normalizeText(item.answer),
      difficulty: normalizeDifficulty(item.difficulty)
    };

    if (!isQuestionValid(questionPayload)) {
      continue;
    }

    const fingerprint = buildQuestionFingerprint(questionPayload);
    if (localFingerprints.has(fingerprint)) {
      continue;
    }
    localFingerprints.add(fingerprint);

    // Optional duplicate-detection against existing questions in the same chunk.
    const existing = await QuizQuestion.findAll({ where: { chunk_id: chunk.id } });
    const existingSet = new Set(
      existing.map((q) =>
        buildQuestionFingerprint({
          question_text: q.question_text,
          question_type: q.question_type,
          options: q.options,
          correct_answer: q.correct_answer
        })
      )
    );

    if (existingSet.has(fingerprint)) {
      continue;
    }

    const question = await QuizQuestion.create({
      chunk_id: chunk.id,
      question_text: questionPayload.question_text,
      question_type: questionPayload.question_type,
      options: questionPayload.options,
      correct_answer: questionPayload.correct_answer,
      difficulty: questionPayload.difficulty
    });

    created.push(question);
  }

  return created;
}

module.exports = {
  generateQuestionsForChunk
};
