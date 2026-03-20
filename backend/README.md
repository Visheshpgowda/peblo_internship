# Peblo AI Backend Engineer Challenge

Mini Content Ingestion + Adaptive Quiz Engine

This repository implements a backend prototype that ingests educational PDFs, extracts structured chunks, generates traceable quiz questions using an LLM, stores everything in PostgreSQL, and serves adaptive quiz APIs.

## 1. Architecture

High-level flow:

1. PDF uploaded to `POST /ingest`
2. Text extracted and cleaned (`pdf-parse`)
3. Text chunked into ~300-500 word chunks
4. Chunks stored in PostgreSQL (`content_chunks`)
5. LLM generates `MCQ`, `TRUE_FALSE`, `FILL_BLANK`
6. Questions stored with `chunk_id` traceability
7. Students retrieve quiz via `GET /quiz`
8. Students submit answers via `POST /submit-answer`
9. Adaptive logic recommends next difficulty

## 2. Tech Stack

- Backend: Node.js + Express
- DB: PostgreSQL + Sequelize ORM
- PDF parsing: pdf-parse
- LLM: OpenAI
- Env handling: dotenv

## 3. Project Structure

```
backend/
├── package.json
├── .env.example
├── .gitignore
├── README.md
├── public/
│   ├── index.html
│   ├── styles.css
│   └── app.js
└── src/
    ├── app.js
    ├── server.js
    ├── config/
    │   └── env.js
    ├── db/
    │   └── sequelize.js
    ├── models/
    │   └── index.js
    ├── routes/
    │   ├── ingestRouter.js
    │   ├── quizRouter.js
    │   └── studentRouter.js
    └── services/
        ├── pdfIngestionService.js
        ├── chunkingService.js
        ├── quizGenerationService.js
        └── adaptiveService.js
```

## 4. Data Model

### `sources`
- `id`
- `title`
- `subject`
- `grade`
- `uploaded_at`

### `content_chunks`
- `id`
- `source_id`
- `chunk_text`
- `chunk_index`
- `topic`

### `quiz_questions`
- `id`
- `chunk_id`
- `question_text`
- `question_type` (`MCQ`, `TRUE_FALSE`, `FILL_BLANK`)
- `options` (JSON)
- `correct_answer`
- `difficulty` (`easy`, `medium`, `hard`)
- `created_at`

### `student_answers`
- `id`
- `student_id`
- `question_id`
- `selected_answer`
- `is_correct`
- `answered_at`

## 5. Environment Variables

Copy `.env.example` to `.env`:

```bash
copy .env.example .env
```

Set values:

```env
PORT=8000
DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/learning_platform
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
```

Important: Do not commit real credentials.

## 6. Setup and Run

1. Install Node.js 18+
2. Create PostgreSQL DB (example: `learning_platform`)
3. Install dependencies:

```bash
npm install
```

4. Start server:

```bash
npm run dev
```

or

```bash
npm start
```

Server: `http://localhost:8000`

## 7. API Endpoints

### `POST /ingest`
Ingest one PDF and generate questions immediately.

Form-data fields:
- `file` (PDF)
- `title`
- `subject`
- `grade`
- `topic` (optional)

### `POST /generate-quiz`
Challenge-aligned endpoint to generate questions for an existing chunk.

Body:
```json
{ "chunk_id": "..." }
```

### `POST /quiz/generate`
Alias of `/generate-quiz`.

### `GET /quiz?topic=shapes&difficulty=easy`
Retrieve quiz questions with filters:
- `topic`
- `difficulty`
- `question_type`
- `limit`
- `offset`

### `POST /submit-answer`
Submit a student answer.

Body:
```json
{
  "student_id": "S001",
  "question_id": "Q12",
  "selected_answer": "3"
}
```

### `GET /students/:student_id/performance`
Student performance summary and recommended difficulty.

### `GET /sources`
List ingested source documents.

### `GET /sources/:source_id/chunks`
Inspect extracted chunked content for one source.

### `GET /health`
Health check.

## 8. Adaptive Difficulty Logic

Difficulty ladder: `easy -> medium -> hard`

- Correct answer: move up one step (capped at hard)
- Incorrect answer: move down one step (floored at easy)

Performance recommendation:
- accuracy >= 75% -> hard
- accuracy >= 50% -> medium
- accuracy < 50% -> easy

## 9. AI/LLM Integration Notes

- Prompt requests exactly 3 question types per chunk.
- JSON-only response parsing (`response_format: json_object`).
- Validation rules prevent malformed questions.
- Duplicate detection skips repeated questions for same chunk.
- Traceability maintained through `chunk_id` and `source_chunk_id` in API response.

## 10. Sample Outputs

### A. Example extracted chunk JSON

```json
{
  "source_id": "2d0c8f35-2a26-4ee4-9c41-2cdf2df02041",
  "chunk_id": "5f8b3d41-bad2-43ec-9f1e-8f2ac86db013",
  "grade": 1,
  "subject": "Math",
  "topic": "Shapes",
  "text": "A triangle has three sides and three corners..."
}
```

### B. Example generated question

```json
{
  "question": "How many sides does a triangle have?",
  "type": "MCQ",
  "options": ["2", "3", "4", "5"],
  "answer": "3",
  "difficulty": "easy",
  "source_chunk_id": "5f8b3d41-bad2-43ec-9f1e-8f2ac86db013"
}
```

### C. Example `POST /submit-answer` response

```json
{
  "answer_id": "87a3b3c3-e378-4978-8bc3-ab52ea5f37ad",
  "student_id": "S001",
  "question_id": "e56e54c9-cece-4ca2-85dc-4b1d2425d870",
  "selected_answer": "3",
  "is_correct": true,
  "correct_answer": "3",
  "next_difficulty": "medium",
  "message": "Correct! Well done."
}
```
