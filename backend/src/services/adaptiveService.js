const LEVELS = ["easy", "medium", "hard"];

function adjustDifficulty(currentDifficulty, isCorrect) {
  const currentIndex = Math.max(0, LEVELS.indexOf(currentDifficulty));
  const nextIndex = isCorrect
    ? Math.min(currentIndex + 1, LEVELS.length - 1)
    : Math.max(currentIndex - 1, 0);
  return LEVELS[nextIndex];
}

function recommendedByAccuracy(accuracy) {
  if (accuracy >= 0.75) {
    return "hard";
  }
  if (accuracy >= 0.5) {
    return "medium";
  }
  return "easy";
}

module.exports = {
  adjustDifficulty,
  recommendedByAccuracy
};
