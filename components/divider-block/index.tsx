'use client'

import {
  normalizeSectionBackground,
  sectionSemanticSurfaceClasses,
  sectionSurfaceAttrs,
} from '@/lib/section-background'
import { cn } from '@/lib/utils'
import type { DividerBlockProps } from '@/types/components/divider-block-type'

export default function DividerBlock({
  active = true,
  size = 'zero',
  backgroundColor,
}: DividerBlockProps) {
  if (!active) return null

  const bg = normalizeSectionBackground(backgroundColor)
  const padding =
    size === 'small' ? 'py-4' : size === 'medium' ? 'py-8' : size === 'large' ? 'py-24' : 'py-0'

  return (
    <div
      data-background-color={bg}
      {...sectionSurfaceAttrs(bg)}
      className={cn('w-full flex justify-center px-5', padding, sectionSemanticSurfaceClasses(bg))}
    >
      <div className="container">
        <hr className="w-full border-t border-border" />
      </div>
    </div>
  )
}
