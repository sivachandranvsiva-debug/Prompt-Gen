# NanoAnime Studio

The gallery works offline after its first visit. Copy/Open actions stage the selected style prompt in the clipboard; Gemini itself does not accept a prompt URL, so paste with Ctrl+V (or Cmd+V on macOS).

## Paste Staged Prompt userscript

1. Install Tampermonkey or Violentmonkey in your browser.
2. Create a new userscript and paste in [`gemini-paste-staged-prompt.user.js`](./gemini-paste-staged-prompt.user.js).
3. Open Gemini, click **Paste Staged Prompt**, and review the inserted text. The script never clicks Send. If clipboard access is unavailable, it offers a manual paste box.

The script only runs on `https://gemini.google.com/*`. Gemini can change its composer markup; if pasting stops working, update the composer selectors in the userscript.

## Generate in App (API)

Open a style's details, expand **Generate in App (API)**, enter a Gemini API key, then select **Generate image**. The app calls Google's Gemini Interactions API using `gemini-nano-banana-3`; generation requires an internet connection and may incur API charges. The key stays in the page's memory and is cleared when the details dialog closes, but it is visible in browser developer tools and sent directly to Google.

This client-side key flow is for personal local use only. For a shared or production deployment, replace the direct browser request with an authenticated backend proxy that stores the key server-side and enforces rate limits. No backend proxy is included. Direct API calls can also be rejected by key restrictions or browser CORS.

See Google's [image-generation API documentation](https://aistudio.google.com/docs/image-generation) and [AI Studio API key page](https://aistudio.google.com/app/apikey).