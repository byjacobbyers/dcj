'use client'

/**
 * This configuration is used to for the Sanity Studio that’s mounted on the `/studio` route
 */

import { visionTool } from '@sanity/vision'
import { defineConfig } from 'sanity'
import { structureTool } from 'sanity/structure'
import { codeInput } from '@sanity/code-input'
import { presentationTool } from 'sanity/presentation'
import { muxInput } from 'sanity-plugin-mux-input'
import { media } from 'sanity-plugin-media'

import { getPublicSiteUrl } from './lib/site-url'
import {
  browseSectionGalleryAction,
  SECTION_DOC_TYPES,
} from './sanity/actions/browse-section-gallery-action'
import { apiVersion, dataset, projectId } from './sanity/env'
import { schema } from './sanity/schemas'
import { structure } from './sanity/structure'
import { reportsTool } from './sanity/tools/reports-tool'

const baseUrl = getPublicSiteUrl()

/**
 * Document types offered in the global "+" (new document) menu: only content
 * authored from scratch. Singletons (site settings), navigation, redirects,
 * announcements and retired types (post) are reachable from their structure
 * panes — or nowhere, on purpose — so they only add noise to the menu.
 */
const GLOBAL_NEW_DOCUMENT_TYPES = new Set(['page', 'event', 'team'])

export default defineConfig({
  name: 'default',
  title: 'Denver Contact Jam',
  basePath: '/studio',
  projectId,
  dataset,
  schema,
  plugins: [
    structureTool({ structure }),
    codeInput(),
    media(),
    muxInput(),
    presentationTool({
      previewUrl: {
        origin:
          process.env.SANITY_STUDIO_PREVIEW_ORIGIN?.replace(/\/+$/, '') || baseUrl,
        preview: '/',
        draftMode: { enable: '/api/draft-mode/enable' },
      },
      resolve: {
        locations: {
          page: {
            select: { title: 'title', slug: 'slug.current' },
            resolve: (doc) => ({
              locations: [
                {
                  title: doc?.title || 'Untitled',
                  href: doc?.slug === 'home' ? '/' : `/${doc?.slug || ''}`,
                },
              ],
            }),
          },
          event: {
            select: { title: 'title', slug: 'slug.current' },
            resolve: (doc) => ({
              locations: [
                {
                  title: doc?.title || 'Untitled',
                  href: `/events/${doc?.slug || ''}`,
                },
              ],
            }),
          },
        },
      },
    }),
    // Vision is a developer query console. Next inlines NODE_ENV into the
    // Studio bundle at build time, so it is simply absent from production.
    // This declutters the toolbar; it is not an access control, since anyone
    // who can open the Studio can still query the API directly.
    ...(process.env.NODE_ENV === 'development'
      ? [visionTool({ defaultApiVersion: apiVersion })]
      : []),
  ],
  tools: (prev) => [...prev, reportsTool()],
  document: {
    actions: (prev, context) =>
      SECTION_DOC_TYPES.has(context.schemaType)
        ? [...prev, browseSectionGalleryAction]
        : prev,
    newDocumentOptions: (prev, { creationContext }) => {
      if (creationContext.type === 'global') {
        return prev.filter((template) => GLOBAL_NEW_DOCUMENT_TYPES.has(template.templateId))
      }
      // Other contexts (reference fields, structure panes) must keep every
      // template, or creating e.g. a redirect from its pane would break.
      return prev
    },
  },
  tasks: {
    enabled: false,
  },
  releases: {
    enabled: false,
  },
  scheduledDrafts: {
    enabled: false,
  },
})
