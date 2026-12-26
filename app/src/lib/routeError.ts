import { isRouteErrorResponse } from 'react-router'

export interface RouteErrorView {
  kind: 'offline' | 'not-found' | 'unexpected'
  title: string
  message: string
}

/**
 * What to tell the reader about a failed route. A rejected `fetch` is a `TypeError`, so a network failure and a
 * browser that reports itself offline both read as "offline"; a 404 response is "not found"; the rest is unexpected.
 */
export function describeRouteError(error: unknown, online: boolean): RouteErrorView {
  if (!online || error instanceof TypeError) {
    return {
      kind: 'offline',
      title: 'You’re offline.',
      message: 'This page needs a connection. It reloads by itself when you’re back online. Your progress is safe.',
    }
  }
  if (isRouteErrorResponse(error) && error.status === 404) {
    return {
      kind: 'not-found',
      title: 'There’s no floor here.',
      message: 'That address leads nowhere. It may have moved, or the link has a typo.',
    }
  }
  return {
    kind: 'unexpected',
    title: 'That didn’t load.',
    message: 'Check your connection, then try again. Your progress is safe.',
  }
}
