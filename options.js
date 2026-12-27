const form = document.getElementById('settings-form')
const status = document.getElementById('status')
const apiKeyInput = document.getElementById('apiKey')
const toggleKey = document.getElementById('toggle-key')

chrome.storage.local.get(
  {
    provider: 'gemini',
    apiKey: '',
    model: '',
    defaultTone: 'professional',
  },
  (settings) => {
    form.provider.value = settings.provider || 'gemini'
    form.apiKey.value = settings.apiKey || ''
    form.model.value = settings.model || ''
    form.defaultTone.value = settings.defaultTone || 'professional'
  },
)

form.addEventListener('submit', (event) => {
  event.preventDefault()
  chrome.storage.local.set(
    {
      provider: form.provider.value,
      apiKey: form.apiKey.value.trim(),
      model: form.model.value.trim(),
      defaultTone: form.defaultTone.value,
    },
    () => {
      status.hidden = false
      status.textContent = 'Saved.'
      setTimeout(() => {
        status.hidden = true
      }, 1500)
    },
  )
})

toggleKey.addEventListener('click', () => {
  const showing = apiKeyInput.type === 'text'
  apiKeyInput.type = showing ? 'password' : 'text'
  toggleKey.textContent = showing ? 'Show key' : 'Hide key'
})
