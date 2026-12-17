import { createElement } from 'react'
import { embedUrl, type YouTubeProps } from './youTubeUrl'

// Desktop: YouTube's own player in an iframe (main.cjs gives its requests the Referer it needs).

export function YouTube({ id, start, autoPlay = true }: YouTubeProps) {
  return createElement('iframe', {
    src: embedUrl(id, start, autoPlay),
    title: 'YouTube video',
    allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen',
    allowFullScreen: true,
    style: { width: '100%', height: '100%', border: 0, display: 'block', backgroundColor: '#000' }
  })
}
