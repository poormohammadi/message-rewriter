const TONE_PROMPTS = {
  professional:
    'Rewrite this message in clear, professional English. Keep the same meaning. Do not add greetings or sign-offs that were not in the original. Output only the rewritten message.',
  friendly:
    'Rewrite this message in friendly, natural English. Keep the same meaning. Do not add greetings or sign-offs that were not in the original. Output only the rewritten message.',
  concise:
    'Rewrite this message shorter and clearer in English. Keep the same meaning. Output only the rewritten message.',
  grammar:
    'Fix grammar, spelling, and awkward phrasing. Keep the same language as the input unless it is clearly broken English meant to become English. Keep meaning and tone. Output only the corrected message.',
  english:
    'Translate or rewrite this into natural professional English. Keep the same meaning. Output only the English message.',
}

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(
    { provider: 'gemini', model: '', apiKey: '', defaultTone: 'professional' },
    (settings) => {
      chrome.storage.local.set(settings)
    },
  )
})

let lastFocus = null

chrome.action.onClicked?.addListener?.(() => {
  chrome.runtime.openOptionsPage()
})

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'FIELD_FOCUSED') {
    if (sender.tab?.id != null) {
      lastFocus = { tabId: sender.tab.id, frameId: sender.frameId ?? 0 }
    }
    return false
  }

  if (message?.type === 'REWRITE_ACTIVE') {
    forwardRewrite(message.tone)
      .then((result) => sendResponse(result))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error?.message || String(error),
        }),
      )
    return true
  }

  if (message?.type === 'REWRITE') {
    rewrite(message.payload)
      .then((text) => sendResponse({ ok: true, text }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error?.message || String(error),
        }),
      )
    return true
  }

  if (message?.type === 'OPEN_OPTIONS') {
    chrome.runtime.openOptionsPage()
    sendResponse({ ok: true })
    return false
  }

  return false
})

async function forwardRewrite(tone) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) {
    throw new Error('No active tab.')
  }

  const frameId = lastFocus?.tabId === tab.id ? lastFocus.frameId : 0

  try {
    const response = await chrome.tabs.sendMessage(
      tab.id,
      { type: 'REWRITE_ACTIVE', tone },
      { frameId },
    )
    return response || { ok: false, error: 'Click a draft field first, then open Rewrite.' }
  } catch (_error) {
    throw new Error('Click a draft field on this page first, then open Rewrite.')
  }
}

async function getSettings() {
  return chrome.storage.local.get({
    provider: 'gemini',
    model: '',
    apiKey: '',
    defaultTone: 'professional',
  })
}

async function rewrite({ text, tone }) {
  const trimmed = (text || '').trim()
  if (!trimmed) {
    throw new Error('Nothing to rewrite — type a draft first.')
  }

  const settings = await getSettings()
  if (!settings.apiKey?.trim()) {
    throw new Error('Add your API key in Message Rewriter settings.')
  }

  const instruction = TONE_PROMPTS[tone] || TONE_PROMPTS.professional
  const provider = settings.provider === 'openai' ? 'openai' : 'gemini'

  if (provider === 'openai') {
    return rewriteWithOpenAI(settings.apiKey.trim(), settings.model, instruction, trimmed)
  }

  return rewriteWithGemini(settings.apiKey.trim(), settings.model, instruction, trimmed)
}

async function rewriteWithGemini(apiKey, model, instruction, text) {
  const modelId = (model || 'gemini-helium').trim()
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelId)}:generateContent?key=${encodeURIComponent(apiKey)}`

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          role: 'user',
          parts: [{ text: `${instruction}\n\n---\n${text}` }],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 2048,
        thinkingConfig: {
          thinkingLevel: 'MINIMAL',
        },
      },
    }),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(formatProviderError('Gemini', response.status, data))
  }

  const out =
    data?.candidates?.[0]?.content?.parts
      ?.filter((part) => !part.thought)
      ?.map((part) => part.text || '')
      ?.join('')
      ?.trim() || ''

  if (!out) {
    throw new Error('Gemini returned an empty response. Try another model or check quota.')
  }

  return stripWrappingQuotes(out)
}

async function rewriteWithOpenAI(apiKey, model, instruction, text) {
  const modelId = (model || 'gpt-4o-mini').trim()
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: modelId,
      temperature: 0.4,
      messages: [
        { role: 'system', content: instruction },
        { role: 'user', content: text },
      ],
    }),
  })

  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error(formatProviderError('OpenAI', response.status, data))
  }

  const out = data?.choices?.[0]?.message?.content?.trim() || ''
  if (!out) {
    throw new Error('OpenAI returned an empty response.')
  }

  return stripWrappingQuotes(out)
}

function formatProviderError(name, status, data) {
  const detail =
    data?.error?.message ||
    data?.error?.status ||
    data?.message ||
    (typeof data?.error === 'string' ? data.error : null) ||
    `HTTP ${status}`

  if (status === 401 || status === 403) {
    return `${name} rejected the API key (${detail}).`
  }
  if (status === 429) {
    return `${name} rate limit / quota hit (${detail}).`
  }

  return `${name} error: ${detail}`
}

function stripWrappingQuotes(text) {
  const trimmed = text.trim()
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith('“') && trimmed.endsWith('”'))
  ) {
    return trimmed.slice(1, -1).trim()
  }
  return trimmed
}
