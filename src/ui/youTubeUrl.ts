// The address of YouTube's embedded player for a video (shared by the phone and desktop players).

export interface YouTubeProps {
  id: string
  /** Seconds in, from a link's t= or start=. */
  start?: number
  autoPlay?: boolean
}

/** Where the player's page says it's embedded: YouTube refuses to play for pages that don't say. */
export const EMBED_ORIGIN = 'https://deli5150.github.io'

export function embedUrl(id: string, start?: number, autoPlay = true): string {
  const q = new URLSearchParams({ autoplay: autoPlay ? '1' : '0', playsinline: '1', rel: '0', modestbranding: '1' })
  if (start) q.set('start', String(Math.floor(start)))
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?${q}`
}
