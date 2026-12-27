# Message Rewriter

Lightweight Chrome extension (MV3) that rewrites drafts **in place** on Slack, Gmail, LinkedIn, and any other site with a text field — using **your own** Gemini or OpenAI API key.

## Free vs paid

| Provider | Works with free chat account? | Notes |
| --- | --- | --- |
| **Gemini** | Use a **Google AI Studio API key** | Best free option. Free quota from [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Default model: `gemini-helium`. |
| **OpenAI** | No — ChatGPT login ≠ API key | Needs [platform.openai.com](https://platform.openai.com) billing / credits. Default model: `gpt-4o-mini`. |

ChatGPT Free / Plus does **not** give you an API token you can paste here.

## Install (Chrome / Edge / Brave / Arc)

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select this folder
4. Open the extension **Options** (or the toolbar popup → Open settings)
5. Paste a Gemini API key from a personal (non-company) account, save

## Use

1. Click the draft field and type. Nothing appears on the page.
2. Click the **Message Rewriter** button in the Chrome toolbar.
3. Pick a tone from the dropdown: Professional / Friendly / Concise / Fix grammar / → English
4. The field text is replaced in place

## Privacy

- API key is stored in `chrome.storage.local` on this browser profile only (not synced)
- Draft text is sent only to the provider you chose (Gemini or OpenAI), only when you click a tone
- Nothing is sent to a third-party rewrite SaaS

## Files

- `manifest.json` — MV3 config
- `background.js` — Gemini / OpenAI calls
- `content.js` — remembers the focused draft and rewrites it
- `popup.html` / `popup.js` — toolbar dropdown with rewrite tones
- `options.*` — settings page
- `popup.*` — quick status + link to settings
