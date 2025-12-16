function extractUltraCleanText() {
  // 1️⃣ Clone DOM (never touch live page)
  const clone = document.cloneNode(true);

  // 2️⃣ Remove global noise early (performance win)
  const GLOBAL_REMOVE = [
    "script","style","noscript","iframe","svg","canvas",
    "nav","header","footer","aside","form","button","input",
    "[aria-hidden='true']","[role='navigation']","[role='banner']"
  ];

  GLOBAL_REMOVE.forEach(sel => {
    clone.querySelectorAll(sel).forEach(el => el.remove());
  });

  // 3️⃣ Candidate containers (semantic priority)
  const candidates = [
    ...clone.querySelectorAll("article, main, section, div")
  ];

  // 4️⃣ Score containers by text density
  let bestNode = null;
  let bestScore = 0;

  for (const node of candidates) {
    const text = node.innerText?.trim();
    if (!text || text.length < 200) continue;

    const pCount = node.querySelectorAll("p").length;
    const linkCount = node.querySelectorAll("a").length;
    const textLength = text.length;

    // Density scoring
    const score =
      textLength +
      pCount * 120 -
      linkCount * 80;

    if (score > bestScore) {
      bestScore = score;
      bestNode = node;
    }
  }

  const root = bestNode || clone.body;

  // 5️⃣ Paragraph-level filtering (VERY IMPORTANT)
  const paragraphs = Array.from(
    root.querySelectorAll("p, li, blockquote")
  );

  let output = [];

  for (const el of paragraphs) {
    let text = el.innerText?.trim();
    if (!text) continue;

    // Drop short / menu-like lines
    if (text.length < 40) continue;

    // Drop navigation-heavy lines
    const wordCount = text.split(/\s+/).length;
    if (wordCount < 8) continue;

    // Drop link-dominated text
    const linkTextLen = Array.from(el.querySelectorAll("a"))
      .map(a => a.innerText.length)
      .reduce((a, b) => a + b, 0);

    if (linkTextLen / text.length > 0.35) continue;

    output.push(text);
  }

  // 6️⃣ Join + normalize
  let finalText = output.join("\n\n");

  finalText = finalText
    .replace(/\t+/g, " ")
    .replace(/[ ]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // 7️⃣ Hard safety limit (AI-safe)
  const MAX_CHARS = 180_000;
  if (finalText.length > MAX_CHARS) {
    finalText =
      finalText.slice(0, MAX_CHARS) +
      "\n\n[Content truncated for performance]";
  }

  return finalText;
}

// 8️⃣ Message bridge
chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.action === "extract") {
    try {
      sendResponse({ text: extractUltraCleanText() });
    } catch {
      sendResponse({ text: "Extraction failed." });
    }
  }
});
