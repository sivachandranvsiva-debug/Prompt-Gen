// ==UserScript==
// @name         NanoAnime Studio - Paste Staged Prompt
// @namespace    https://nanoanime.local/userscripts
// @version      1.0.0
// @description  Manually paste the staged clipboard prompt into Gemini without submitting it.
// @match        https://gemini.google.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  const buttonId = "nanoanime-paste-staged-prompt";
  if (document.getElementById(buttonId)) return;

  const button = document.createElement("button");
  button.id = buttonId;
  button.type = "button";
  button.textContent = "Paste Staged Prompt";
  button.title = "Paste from clipboard into Gemini. This will not send the prompt.";
  button.style.cssText = [
    "position:fixed",
    "right:20px",
    "bottom:20px",
    "z-index:2147483647",
    "padding:12px 16px",
    "border:1px solid #d87ebc",
    "border-radius:10px",
    "background:#382448",
    "color:#fff",
    "font:600 14px system-ui,sans-serif",
    "box-shadow:0 6px 24px #0008",
    "cursor:pointer"
  ].join(";");

  const status = document.createElement("div");
  status.id = "nanoanime-paste-staged-status";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  button.setAttribute("aria-describedby", status.id);
  status.style.cssText = [
    "position:fixed",
    "right:20px",
    "bottom:72px",
    "z-index:2147483647",
    "max-width:min(360px,calc(100vw - 40px))",
    "padding:8px 11px",
    "border-radius:8px",
    "background:#17131eeF",
    "color:#fff",
    "font:12px/1.5 system-ui,sans-serif"
  ].join(";");

  function findComposer() {
    const candidates = document.querySelectorAll(
      'rich-textarea [contenteditable="true"], [contenteditable="true"][role="textbox"], [contenteditable="true"], textarea'
    );
    return [...candidates].find((candidate) => {
      if (candidate.closest(`#${buttonId}`) || candidate === status) return false;
      const rect = candidate.getBoundingClientRect();
      const style = getComputedStyle(candidate);
      return rect.width > 0 && rect.height > 0 && style.visibility !== "hidden" && style.display !== "none";
    });
  }

  async function readStagedPrompt() {
    try {
      if (window.isSecureContext && navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text.trim()) return text;
      }
    } catch (error) {
      status.textContent = "Clipboard access was denied. Paste the staged prompt in the manual box.";
    }
    return window.prompt("Paste the staged NanoAnime prompt here. It will not be sent automatically.") || "";
  }

  function insertPrompt(composer, text) {
    composer.focus();
    if (composer instanceof HTMLTextAreaElement || composer instanceof HTMLInputElement) {
      const start = composer.selectionStart ?? composer.value.length;
      const end = composer.selectionEnd ?? composer.value.length;
      composer.setRangeText(text, start, end, "end");
      composer.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
      return;
    }

    if (document.execCommand("insertText", false, text)) return;
    composer.textContent = text;
    composer.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
  }

  button.addEventListener("click", async () => {
    const composer = findComposer();
    if (!composer) {
      status.textContent = "Gemini's prompt box was not found. Open a chat, then try again.";
      return;
    }

    button.disabled = true;
    try {
      const text = await readStagedPrompt();
      if (!text.trim()) {
        status.textContent = "No prompt was pasted.";
        return;
      }
      insertPrompt(composer, text);
      status.textContent = "Prompt pasted. Review it and press Send when ready.";
    } catch (error) {
      console.error("Could not paste the staged prompt into Gemini.", error);
      status.textContent = "Could not paste the prompt. Focus Gemini's prompt box and try again.";
    } finally {
      button.disabled = false;
    }
  });

  document.body.append(button, status);
})();
