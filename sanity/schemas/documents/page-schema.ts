import { defineField, defineType } from 'sanity'
import { DocumentIcon } from '@sanity/icons/Document'
import ComponentsIndexNoticeInput from '../inputs/components-index-notice-input'

export default defineType({
  name: 'page',
  title: 'Page',
  type: 'document',
  icon: DocumentIcon,
  groups: [
    { title: 'Page content', name: 'page', default: true },
    { title: 'SEO & Settings', name: 'seo' },
    { title: 'JSON-LD', name: 'jsonLd' },
  ],
  fields: [
    defineField({
      name: 'componentsIndexNotice',
      title: 'Components reference',
      type: 'string',
      group: 'page',
      hidden: ({ document }) =>
        (document?.slug as { current?: string } | undefined)?.current !== 'components',
      components: {
        input: ComponentsIndexNoticeInput,
      },
    }),
    defineField({
      title: 'Title',
      name: 'title',
      type: 'string',
      group: 'page',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      title: 'Slug',
      name: 'slug',
      type: 'slug',
      group: 'page',
      options: { source: 'title', maxLength: 96 },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      title: 'Background Color',
      name: 'backgroundColor',
      type: 'string',
      group: 'page',
      description:
        'Primary and Secondary use solid theme surfaces. Silk adds an animated fabric-style backdrop behind page sections.',
      options: {
        list: [
          { title: 'Silk', value: 'silk' },
          { title: 'Primary', value: 'primary' },
          { title: 'Secondary', value: 'secondary' },
        ],
      },
      initialValue: 'primary',
    }),
    defineField({
      title: 'Show "Print document" button',
      name: 'showPrintButton',
      type: 'boolean',
      group: 'page',
      initialValue: false,
      description:
        'Adds a Print document button above the first section. Printing uses a clean light layout — meant for document pages like agreements, protocols, and the waiver.',
    }),
    defineField({
      title: 'Show "Copy for AI" button',
      name: 'showCopyForAiButton',
      type: 'boolean',
      group: 'page',
      initialValue: false,
      description:
        'Adds a Copy for AI button next to Print document. It copies this page as clean Markdown, ready to paste into an AI chat.',
    }),
    defineField({
      name: 'sections',
      type: 'sections',
      group: 'page',
      title: 'Page sections',
      description: 'Add, edit, and reorder sections',
    }),
    defineField({
      title: 'SEO / Share Settings',
      name: 'seo',
      type: 'seo',
      group: 'seo',
      options: { collapsible: true, collapsed: false },
    }),
    defineField({
      name: 'jsonLd',
      title: 'Page JSON-LD',
      type: 'pageJsonLd',
      group: 'jsonLd',
      description:
        'Optional overrides for structured data. The base schema and FAQ blocks stay automatic.',
      options: { collapsible: true, collapsed: true },
    }),
  ],
  preview: {
    select: { title: 'title', slug: 'slug.current' },
    prepare({ title, slug }) {
      return { title, subtitle: slug === 'home' ? 'Home Page' : `/${slug}` }
    },
  },
})
