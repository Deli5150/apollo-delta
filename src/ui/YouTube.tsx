import { Linking } from 'react-native'
import { WebView } from 'react-native-webview'
import { EMBED_ORIGIN, embedUrl, type YouTubeProps } from './youTubeUrl'

// Phones: YouTube's own player in a WebView. It's loaded inside a small page of ours (with the app's
// website as its address) so YouTube gets the Referer it insists on; without one it shows "Error
// 153". Full screen works from the player's button. Links out of the player (the YouTube logo,
// "Watch on YouTube") open in the YouTube app or browser instead of inside the box.

const YOUTUBE_PAGE = /^https?:\/\/((www|m|music)\.)?(youtube(-nocookie)?\.com|youtu\.be)\//i
const EMBED = /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\//i

function out(url: string): false {
  void Linking.openURL(url)
  return false
}

export function YouTube({ id, start, autoPlay = true }: YouTubeProps) {
  const src = embedUrl(id, start, autoPlay)
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;height:100%;background:#000;overflow:hidden}iframe{position:absolute;top:0;left:0;width:100%;height:100%;border:0}</style></head><body><iframe src="${src}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></body></html>`
  return (
    <WebView
      source={{ html, baseUrl: `${EMBED_ORIGIN}/apollo-delta/` }}
      style={{ flex: 1, backgroundColor: '#000' }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      allowsInlineMediaPlayback
      allowsFullscreenVideo
      mediaPlaybackRequiresUserAction={false}
      setSupportMultipleWindows={false}
      onShouldStartLoadWithRequest={(req) => {
        // Our page and the player itself load here. A YouTube page the player links to (the channel,
        // the title, "Watch on YouTube") goes out to the YouTube app, whichever frame it's for, and
        // so does anything that would replace our page.
        if (YOUTUBE_PAGE.test(req.url) && !EMBED.test(req.url)) return out(req.url)
        if (!req.isTopFrame || req.url.startsWith(EMBED_ORIGIN) || req.url === 'about:blank') return true
        return out(req.url)
      }}
    />
  )
}
