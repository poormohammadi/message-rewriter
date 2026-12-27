;(() => {
  let activeEl = null

  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('mousedown', onMouseDown, true)

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'REWRITE_ACTIVE') return false

    if (!activeEl || !document.contains(activeEl)) {
      sendResponse({ ok: false, error: 'Click a draft field first, then open Rewrite.' })
      return false
    }

    rewriteActive(message.tone)
      .then((text) => sendResponse({ ok: true, text }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error?.message || String(error),
        }),
      )
    return true
  })

  function onFocusIn(event) {
    const el = findEditable(event.target)
    if (!el) return
    remember(el)
  }

  function onMouseDown(event) {
    const el = findEditable(event.target)
    if (!el) return
    remember(el)
  }

  function remember(el) {
    activeEl = el
    chrome.runtime.sendMessage({ type: 'FIELD_FOCUSED' }).catch(() => {})
  }

  function findEditable(node) {
    if (!node || node.nodeType !== 1) return null

    if (node.matches?.('textarea, input[type="text"], input:not([type])')) {
      if (node.disabled || node.readOnly) return null
      return node
    }

    if (node.isContentEditable) return node

    const editable = node.closest?.(
      'textarea, input[type="text"], input:not([type]), [contenteditable="true"], [contenteditable=""]',
    )
    if (!editable) return null
    if (editable.matches?.('input, textarea') && (editable.disabled || editable.readOnly)) {
      return null
    }
    return editable
  }

  async function rewriteActive(tone) {
    const text = readText(activeEl)
    if (!text.trim()) {
      throw new Error('Type a draft first.')
    }

    const response = await chrome.runtime.sendMessage({
      type: 'REWRITE',
      payload: { text, tone },
    })

    if (!response?.ok) {
      throw new Error(response?.error || 'Rewrite failed.')
    }

    writeText(activeEl, response.text)
    return response.text
  }

  function readText(el) {
    if (el.matches?.('textarea, input')) return el.value || ''
    return el.innerText || el.textContent || ''
  }

  function writeText(el, value) {
    if (el.matches?.('textarea, input')) {
      const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
      if (setter) setter.call(el, value)
      else el.value = value
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.dispatchEvent(new Event('change', { bubbles: true }))
      el.focus()
      return
    }

    el.focus()
    const selection = window.getSelection()
    const range = document.createRange()
    range.selectNodeContents(el)
    selection.removeAllRanges()
    selection.addRange(range)

    const ok = document.execCommand('insertText', false, value)
    if (!ok) {
      el.textContent = value
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: value, inputType: 'insertText' }))
    }
  }
})()
