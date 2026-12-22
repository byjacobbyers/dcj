'use client'

import {
  normalizeSectionBackground,
  sectionSemanticSurfaceClasses,
  sectionSurfaceAttrs,
} from '@/lib/section-background'
import { cn } from '@/lib/utils'
import type { SpacerBlockProps } from '@/types/components/spacer-block-type'

export default function SpacerBlock({
  active = true,
  size = 'medium',
  backgroundColor,
}: SpacerBlockProps) {
  if (!active) return null

  const bg = normalizeSectionBackground(backgroundColor)
  const height = size === 'small' ? 'h-8' : size === 'large' ? 'h-24' : 'h-12'

  return (
    <div
      data-background-color={bg}
      {...sectionSurfaceAttrs(bg)}
      className={cn('w-full', height, sectionSemanticSurfaceClasses(bg))}
      aria-hidden="true"
    />
  )
}
