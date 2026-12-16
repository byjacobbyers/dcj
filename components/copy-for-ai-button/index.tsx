'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

type CopyState = 'idle' | 'copied' | 'error'

/** The page's Markdown twin: append .md to the path (home is /index.md). */
function markdownTwinPath(): string {
  const path = window.location.pathname
  return path === '/' ? '/index.md' : `${path.replace(/\/$/, '')}.md`
}

/**
 * Copies the page's Markdown twin to the clipboard, ready to paste into an
 * AI chat. Rendered only when the document's `showCopyForAiButton` toggle is
 * on in Sanity.
 */
export default function CopyForAiButton() {
  const [state, setState] = useState<CopyState>('idle')

  const copy = async () => {
    try {
      const fetchText = fetch(markdownTwinPath()).then(async (res) => {
        if (!res.ok) throw new Error(`Markdown twin fetch failed: ${res.status}`)
        return res.text()
      })

      // Safari only allows clipboard writes tied to the user gesture; a
      // promise-valued ClipboardItem keeps the write inside it.
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/plain': fetchText.then((t) => new Blob([t], { type: 'text/plain' })),
          }),
        ])
      } else {
        await navigator.clipboard.writeText(await fetchText)
      }
      setState('copied')
    } catch (error) {
      console.error('Copy for AI failed:', error)
      setState('error')
    }
    setTimeout(() => setState('idle'), 2000)
  }

  return (
    <Button type="button" variant="outline" onClick={copy}>
      {state === 'copied' ? <Check aria-hidden /> : <Copy aria-hidden />}
      {state === 'copied' ? 'Copied' : state === 'error' ? 'Copy failed' : 'Copy for AI'}
    </Button>
  )
}
