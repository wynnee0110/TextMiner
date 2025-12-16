const extractBtn = document.getElementById("extract");
const copyBtn = document.getElementById("copy");
const clearBtn = document.getElementById("clear");
const output = document.getElementById("output");

extractBtn.addEventListener("click", async () => {
  output.value = "Extracting text...";

  const [tab] = await chrome.tabs.query({
    active: true,
    currentWindow: true
  });

  chrome.tabs.sendMessage(tab.id, { action: "extract" }, (response) => {
    if (!response || !response.text) {
      output.value = "Failed to extract text.";
      return;
    }
    output.value = response.text;
  });
});

copyBtn.addEventListener("click", () => {
  if (!output.value) return;
  navigator.clipboard.writeText(output.value);
  copyBtn.textContent = "Copied!";
  setTimeout(() => (copyBtn.textContent = "Copy"), 1000);
});

clearBtn.addEventListener("click", () => {
  output.value = "";
});
