import type { StructureResolver } from 'sanity/structure'
import Page from './page-structure'
import Event from './event-structure'
import Announcement from './announcement-structure'
import SiteSettings from './site-settings-structure'
import Navigation from './navigation-structure'
import Redirect from './redirect-structure'

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    // Blog posts and team members are retired: their schemas stay registered
    // (old data and the posts/team blocks reference them) but they have no
    // pane and no "+" template.
    .items([
      Page(S),
      Event(S),
      Announcement(S),
      SiteSettings(S),
      Navigation(S),
      Redirect(S),
    ])
