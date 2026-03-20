const { DataTypes } = require("sequelize");
const sequelize = require("../db/sequelize");

const Source = sequelize.define(
  "Source",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    title: { type: DataTypes.STRING(255), allowNull: false },
    subject: { type: DataTypes.STRING(100), allowNull: false },
    grade: { type: DataTypes.INTEGER, allowNull: false },
    uploaded_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  { tableName: "sources", timestamps: false }
);

const ContentChunk = sequelize.define(
  "ContentChunk",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    source_id: { type: DataTypes.UUID, allowNull: false },
    chunk_text: { type: DataTypes.TEXT, allowNull: false },
    chunk_index: { type: DataTypes.INTEGER, allowNull: false },
    topic: { type: DataTypes.STRING(200), allowNull: true }
  },
  { tableName: "content_chunks", timestamps: false }
);

const QuizQuestion = sequelize.define(
  "QuizQuestion",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    chunk_id: { type: DataTypes.UUID, allowNull: false },
    question_text: { type: DataTypes.TEXT, allowNull: false },
    question_type: {
      type: DataTypes.ENUM("MCQ", "TRUE_FALSE", "FILL_BLANK"),
      allowNull: false
    },
    options: { type: DataTypes.JSONB, allowNull: true },
    correct_answer: { type: DataTypes.TEXT, allowNull: false },
    difficulty: {
      type: DataTypes.ENUM("easy", "medium", "hard"),
      allowNull: false,
      defaultValue: "easy"
    },
    created_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  { tableName: "quiz_questions", timestamps: false }
);

const StudentAnswer = sequelize.define(
  "StudentAnswer",
  {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    student_id: { type: DataTypes.STRING(100), allowNull: false },
    question_id: { type: DataTypes.UUID, allowNull: false },
    selected_answer: { type: DataTypes.TEXT, allowNull: false },
    is_correct: { type: DataTypes.BOOLEAN, allowNull: false },
    answered_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW }
  },
  { tableName: "student_answers", timestamps: false }
);

Source.hasMany(ContentChunk, { foreignKey: "source_id", onDelete: "CASCADE" });
ContentChunk.belongsTo(Source, { foreignKey: "source_id" });

ContentChunk.hasMany(QuizQuestion, { foreignKey: "chunk_id", onDelete: "CASCADE" });
QuizQuestion.belongsTo(ContentChunk, { foreignKey: "chunk_id" });

QuizQuestion.hasMany(StudentAnswer, { foreignKey: "question_id", onDelete: "CASCADE" });
StudentAnswer.belongsTo(QuizQuestion, { foreignKey: "question_id" });

module.exports = {
  sequelize,
  Source,
  ContentChunk,
  QuizQuestion,
  StudentAnswer
};
