const status = document.getElementById('status')
const meta = document.getElementById('meta')
const toneButtons = [...document.querySelectorAll('[data-tone]')]

document.getElementById('open-settings').addEventListener('click', () => {
  chrome.runtime.openOptionsPage()
})

chrome.storage.local.get({ provider: 'gemini', apiKey: '', defaultTone: 'professional' }, (settings) => {
  if (!settings.apiKey) {
    meta.textContent = 'No API key yet'
    return
  }
  meta.textContent = settings.provider === 'openai' ? 'OpenAI' : 'Gemini'
})

for (const button of toneButtons) {
  button.addEventListener('click', () => runRewrite(button.dataset.tone))
}

async function runRewrite(tone) {
  setBusy(true)
  setStatus('Rewriting…')

  try {
    const response = await chrome.runtime.sendMessage({
      type: 'REWRITE_ACTIVE',
      tone,
    })

    if (!response?.ok) {
      throw new Error(response?.error || 'Rewrite failed.')
    }

    setStatus('Done')
    window.close()
  } catch (error) {
    setStatus(error?.message || String(error), true)
  } finally {
    setBusy(false)
  }
}

function setBusy(next) {
  toneButtons.forEach((button) => {
    button.disabled = next
  })
}

function setStatus(message, isError = false) {
  if (!message) {
    status.hidden = true
    status.textContent = ''
    status.classList.remove('error')
    return
  }
  status.hidden = false
  status.textContent = message
  status.classList.toggle('error', isError)
}
