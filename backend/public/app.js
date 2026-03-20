function pretty(el, data) {
  el.textContent = JSON.stringify(data, null, 2);
}

function getError(err) {
  return { error: String(err) };
}

document.getElementById("ingest-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = document.getElementById("ingest-output");
  out.textContent = "Uploading...";

  try {
    const fd = new FormData();
    fd.append("file", document.getElementById("file").files[0]);
    fd.append("title", document.getElementById("title").value);
    fd.append("subject", document.getElementById("subject").value);
    fd.append("grade", document.getElementById("grade").value);

    const topic = document.getElementById("topic").value;
    if (topic) {
      fd.append("topic", topic);
    }

    const res = await fetch("/ingest", { method: "POST", body: fd });
    pretty(out, await res.json());
  } catch (err) {
    pretty(out, getError(err));
  }
});

document.getElementById("quiz-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = document.getElementById("quiz-output");
  out.textContent = "Loading...";

  try {
    const qs = new URLSearchParams();
    const topic = document.getElementById("quiz-topic").value;
    const difficulty = document.getElementById("quiz-difficulty").value;
    const questionType = document.getElementById("quiz-type").value;

    if (topic) qs.append("topic", topic);
    if (difficulty) qs.append("difficulty", difficulty);
    if (questionType) qs.append("question_type", questionType);

    const res = await fetch(`/quiz?${qs.toString()}`);
    pretty(out, await res.json());
  } catch (err) {
    pretty(out, getError(err));
  }
});

document.getElementById("answer-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = document.getElementById("answer-output");
  out.textContent = "Submitting...";

  try {
    const payload = {
      student_id: document.getElementById("student-id").value,
      question_id: document.getElementById("question-id").value,
      selected_answer: document.getElementById("selected-answer").value
    };

    const res = await fetch("/submit-answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    pretty(out, await res.json());
  } catch (err) {
    pretty(out, getError(err));
  }
});

document.getElementById("perf-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const out = document.getElementById("perf-output");
  out.textContent = "Loading...";

  try {
    const studentId = document.getElementById("perf-student-id").value;
    const res = await fetch(`/students/${encodeURIComponent(studentId)}/performance`);
    pretty(out, await res.json());
  } catch (err) {
    pretty(out, getError(err));
  }
});
