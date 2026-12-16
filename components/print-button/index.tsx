'use client'

import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * Opens the browser print dialog; print output is styled by the
 * `@media print` rules (light palette, hidden chrome). Rendered only when
 * the document's `showPrintButton` toggle is on in Sanity.
 */
export default function PrintButton() {
  return (
    <Button type="button" variant="outline" onClick={() => window.print()}>
      <Printer aria-hidden />
      Print document
    </Button>
  )
}
