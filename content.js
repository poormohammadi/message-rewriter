;(() => {
  let activeEl = null
  let busy = false

  document.addEventListener('focusin', onFocusIn, true)
  document.addEventListener('mousedown', onMouseDown, true)

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== 'REWRITE_ACTIVE') return false

    if (busy) {
      sendResponse({ ok: false, busy: true, error: 'Still rewriting…' })
      return false
    }

    // A field that was focused before this script loaded never fired focusin.
    if (!activeEl || !document.contains(activeEl)) {
      activeEl = findEditable(document.activeElement)
    }

    if (!activeEl) {
      sendResponse({ ok: false, error: 'Click a draft field first, then open Rewrite.' })
      return false
    }

    busy = true
    rewriteActive(message.tone)
      .then((text) => sendResponse({ ok: true, text }))
      .catch((error) =>
        sendResponse({
          ok: false,
          error: error?.message || String(error),
        }),
      )
      .finally(() => {
        busy = false
      })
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
    // After the extension reloads, this copy is orphaned and can no longer talk to it.
    if (!chrome.runtime?.id) {
      document.removeEventListener('focusin', onFocusIn, true)
      document.removeEventListener('mousedown', onMouseDown, true)
      return
    }

    activeEl = el
    chrome.runtime.sendMessage({ type: 'FIELD_FOCUSED' }).catch(() => {})
  }

  function findEditable(node) {
    if (!node || node.nodeType !== 1) return null

    if (node.matches?.('textarea, input[type="text"], input:not([type])')) {
      if (node.disabled || node.readOnly) return null
      return node
    }

    if (node.isContentEditable) {
      // Take the whole editor, not the single line that was clicked.
      let host = node
      while (host.parentElement?.isContentEditable) host = host.parentElement
      return host
    }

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
    // Keep the field we started with, even if focus moves while we wait.
    const field = activeEl
    const indicator = showIndicator(field)

    try {
      const text = readText(field)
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

      writeText(field, response.text)
      indicator.done()
      return response.text
    } catch (error) {
      indicator.fail(error?.message || String(error))
      throw error
    }
  }

  // Drawn over the field, never inside its text, so editors are not disturbed.
  function showIndicator(field) {
    const box = document.createElement('div')
    const pill = document.createElement('div')
    const spinner = document.createElement('span')
    const label = document.createElement('span')

    box.className = 'mr-indicator'
    pill.className = 'mr-indicator-pill'
    pill.setAttribute('role', 'status')
    spinner.className = 'mr-indicator-spinner'
    label.textContent = 'Rewriting…'

    pill.append(spinner, label)
    box.append(pill)
    document.documentElement.append(box)

    let frame = 0
    const place = () => {
      const rect = field.getBoundingClientRect()
      box.style.left = `${rect.left}px`
      box.style.top = `${rect.top}px`
      box.style.width = `${rect.width}px`
      box.style.height = `${rect.height}px`
      box.classList.toggle('mr-compact', rect.height < 48)
      frame = requestAnimationFrame(place)
    }
    place()

    const remove = () => {
      cancelAnimationFrame(frame)
      box.remove()
    }

    return {
      done: remove,
      fail(message) {
        box.classList.add('mr-failed')
        label.textContent = message
        setTimeout(remove, 3500)
      },
    }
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
