import type { StructureResolver } from 'sanity/structure'
import Page from './page-structure'
import Event from './event-structure'
import Team from './team-structure'
import Announcement from './announcement-structure'
import SiteSettings from './site-settings-structure'
import Navigation from './navigation-structure'
import Redirect from './redirect-structure'

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Content')
    // Blog posts are retired: the schema stays registered (old data and the
    // postsBlock reference it) but posts have no pane and no "+" template.
    .items([
      Page(S),
      Event(S),
      Team(S),
      Announcement(S),
      SiteSettings(S),
      Navigation(S),
      Redirect(S),
    ])
