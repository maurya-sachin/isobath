import { useRef, useState } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { AppearanceMenu } from '@/components/AppearanceMenu'
import { ConsentBanner, CookieSettingsButton } from '@/components/ConsentBanner'
import { SearchDialog } from '@/components/SearchDialog'
import { NavIcon } from '@/components/NavIcon'
import { BottomTabs, TopNav } from '@/components/Navigation'
import { Button } from '@/components/ui/button'
import { Wordmark } from '@/components/Wordmark'
import { usePublishedHeight } from '@/hooks/usePublishedHeight'
import { REPO_URL } from '@/lib/repo'
import { AUTHOR, AUTHOR_URL, SITE_NAME } from '@/lib/site'

/** `/<topic>/<chapter>/<question>`. */
const QUESTION_PATH = /^\/(?!practice\/|cheatsheet\/|flashcards\/)[^/]+\/[^/]+\/[^/]+$/

/** A practice or flashcard sitting has its own top bar (SessionLayout), so the site's header and footer step aside. */
const SESSION_PATH = /^\/(practice\/(shaky$|[^/]+\/[^/]+)|flashcards\/)/

/** Its own component, so the height is measured again each time it comes back after a sitting. */
function SiteHeader({ onSearch }: { onSearch: () => void }) {
  const header = useRef<HTMLElement>(null)
  usePublishedHeight(header, '--header-height')
  return (
    <header
      data-aside
      ref={header}
      className="sticky top-0 z-40 flex min-h-16 flex-wrap items-center gap-3 border-b bg-background px-4 py-2 sm:px-6 print:hidden"
    >
      <Link to="/" className="flex min-h-11 items-center text-foreground">
        <Wordmark className="h-7" />
      </Link>
      <TopNav />
      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="outline"
          className="size-11"
          aria-label="Search questions"
          aria-keyshortcuts="Control+K Meta+K"
          onClick={onSearch}
        >
          <NavIcon name="search" />
        </Button>
        <AppearanceMenu />
      </div>
    </header>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  const [searching, setSearching] = useState(false)
  const session = SESSION_PATH.test(pathname)
  const question = QUESTION_PATH.test(pathname)
  return (
    <>
      <a
        href="#main"
        className="sr-only print:hidden focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:border focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
      >
        Skip to content
      </a>
      <ConsentBanner />
      {!session && <SiteHeader onSearch={() => setSearching(true)} />}
      <SearchDialog open={searching} setOpen={setSearching} />
      <Outlet />
      {!session && (
        <footer
          data-aside
          className="mt-16 flex print:hidden flex-wrap items-center gap-x-4 gap-y-1 border-t px-6 py-6 text-sm text-muted-foreground"
        >
          <span>
            {SITE_NAME}, by{' '}
            <a href={AUTHOR_URL} className="text-link hover:text-link-hover">
              {AUTHOR}
            </a>
          </span>
          <Link to="/changelog" className="text-link hover:text-link-hover">
            Changelog
          </Link>
          <a href={REPO_URL} className="text-link hover:text-link-hover">
            GitHub
          </a>
          <Link to="/privacy" className="text-link hover:text-link-hover">
            Privacy
          </Link>
          <CookieSettingsButton />
        </footer>
      )}
      {/* A question has its own button at the bottom, so the menu stays off it. */}
      {!session && !question && <BottomTabs onSearch={() => setSearching(true)} />}
      <ScrollRestoration />
    </>
  )
}
