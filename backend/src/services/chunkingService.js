const TARGET_WORDS = 400;
const MAX_WORDS = 500;

function forceSplitWords(words, maxWords) {
  const out = [];
  for (let i = 0; i < words.length; i += maxWords) {
    out.push(words.slice(i, i + maxWords));
  }
  return out;
}

function splitIntoChunks(text, targetWords = TARGET_WORDS, maxWords = MAX_WORDS) {
  if (!text || !text.trim()) {
    return [];
  }

  const paragraphs = text
    .split("\n\n")
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = [];
  let buffer = [];

  function flush() {
    if (buffer.length) {
      chunks.push({
        chunk_index: chunks.length,
        text: buffer.join(" ")
      });
      buffer = [];
    }
  }

  for (const paragraph of paragraphs) {
    const words = paragraph.split(/\s+/).filter(Boolean);

    if (words.length > maxWords) {
      const slices = forceSplitWords(words, maxWords);
      for (const slice of slices) {
        if (buffer.length + slice.length > maxWords) {
          flush();
        }
        buffer.push(...slice);
        if (buffer.length >= targetWords) {
          flush();
        }
      }
      continue;
    }

    if (buffer.length && buffer.length + words.length > maxWords) {
      flush();
    }

    buffer.push(...words);

    if (buffer.length >= targetWords) {
      flush();
    }
  }

  flush();
  return chunks;
}

module.exports = {
  splitIntoChunks
};
