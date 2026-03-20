const path = require("path");
const express = require("express");
const cors = require("cors");

const ingestRouter = require("./routes/ingestRouter");
const quizRouter = require("./routes/quizRouter");
const studentRouter = require("./routes/studentRouter");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.use("/static", express.static(path.join(__dirname, "../public")));

app.get("/", (_req, res) => {
  res.redirect("/ui");
});

app.get("/ui", (_req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", message: "Node backend is running." });
});

app.use(ingestRouter);
app.use(quizRouter);
app.use(studentRouter);

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({
    message: "Internal server error",
    error: err.message || "Unknown error"
  });
});

module.exports = app;
