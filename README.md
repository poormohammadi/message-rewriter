# Message Rewriter

Chrome extension that rewrites a draft **in place** on Slack, Gmail, LinkedIn, and any other page with a text field. It uses **your own** Gemini or OpenAI API key. Nothing sits on the page while you type.

## What it does

1. Click the draft field and write normally.
2. Click the **Message Rewriter** button in the Chrome toolbar.
3. Choose a tone: Professional, Friendly, Concise, Fix grammar, or → English.
4. The field text is replaced with the rewrite. A spinner sits on the field while it works.

Faster: press **Alt+Shift+R** (Option+Shift+R on Mac) while you are in the field. It rewrites with your default tone, with no menu. Change the keys at `chrome://extensions/shortcuts`.

The extension remembers the last field you clicked, including fields inside iframes.

## Free or paid

| Provider | Free chat account enough? | Notes |
| --- | --- | --- |
| **Gemini** | Use a Google AI Studio API key | Best free path. Create a key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey). Default model: `gemini-3.5-flash-lite`. |
| **OpenAI** | No. A ChatGPT login is not an API key | Needs API credits on [platform.openai.com](https://platform.openai.com). Default model: `gpt-4o-mini`. |

## Install

1. Download or clone this repository.
2. Open `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and select this folder.
5. Pin **Message Rewriter** to the toolbar.
6. Open the extension **Settings**, paste your API key, and save.

Works in Chrome, Edge, Brave, and Arc.

## Settings

- **Provider**: Gemini or OpenAI
- **API key**: stored only in this browser profile
- **Model**: optional. Leave blank for the default
- **Default tone**: saved with the other settings

After you change the files, open `chrome://extensions` and click **Reload** on Message Rewriter, then refresh the page.

## Privacy

- The API key stays in `chrome.storage.local` on this browser profile. It is not synced.
- Draft text is sent only to the provider you chose, and only when you pick a tone.
- No third-party rewrite service sits in between.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `storage` | Save the provider, key, model, and default tone |
| `activeTab` | Reach the tab where you asked for a rewrite |
| `scripting` | Start the page script in a tab that was already open before install or reload |
| `generativelanguage.googleapis.com` | Call Gemini |
| `api.openai.com` | Call OpenAI |
| Page access on `http` and `https` | Read and replace the draft in the field you selected |

## Project files

- `manifest.json` — Manifest V3 config
- `background.js` — provider calls and rewrite routing
- `content.js` — remembers the focused field and writes the result back
- `popup.html` / `popup.js` — toolbar menu
- `options.html` / `options.js` / `options.css` — settings page
- `icons/` — toolbar icons

## License

MIT
