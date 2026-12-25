// What's New, newest first (CHANGELOG.md has the same notes for GitHub releases).

export const CHANGELOG: Array<{ version: string; date: string; notes: string[] }> = [
  {
    version: '1.0.17',
    date: 'December 2026',
    notes: [
      'Menus from the buttons at the top drop down right under the button.',
      'Swipe down on a picture to close it. Tapping around it shows or hides the controls.'
    ]
  },
  {
    version: '1.0.16',
    date: 'December 2026',
    notes: [
      'A new app icon: a smiling astronaut robot.',
      'Every icon in Settings → App Icon is redrawn around the new robot.'
    ]
  },
  {
    version: '1.0.15',
    date: 'December 2026',
    notes: [
      'YouTube videos play right in Apollo Delta, in the feed, on posts and from links in comments.',
      'Prefer the YouTube app? Turn it off in Settings → Media.'
    ]
  },
  {
    version: '1.0.14',
    date: 'December 2026',
    notes: [
      'Swipe right from anywhere on Home to open your subreddits, and it slides out more smoothly.',
      'Tap a picture in the viewer to hide everything else for a clean full-screen view.'
    ]
  },
  {
    version: '1.0.13',
    date: 'December 2026',
    notes: [
      'Swipe in from the left on Home for your subreddits, and from the right to go back.',
      'Swipe comments: left to upvote (further to reply), right to downvote (further to collapse). Change them in Settings → Gestures.',
      'Desktop: a comment’s buttons stay put while you reach for them.'
    ]
  },
  {
    version: '1.0.12',
    date: 'December 2026',
    notes: ['Tapping Posts takes your feed back to the top and loads the newest posts.']
  },
  {
    version: '1.0.11',
    date: 'December 2026',
    notes: ['A search button in a subreddit’s top bar searches that subreddit.']
  },
  {
    version: '1.0.10',
    date: 'December 2026',
    notes: ['Flair filters: tap a flair under a subreddit’s header to see only posts with that flair.']
  },
  {
    version: '1.0.9',
    date: 'December 2026',
    notes: [
      'Save GIF: GIFs save and share as the GIF itself, from the viewer and from a post’s menu.',
      'A post’s menu can save its picture, GIF or video on phones too.',
      'Swiping back on a tab’s own page no longer closes the app on Android.'
    ]
  },
  {
    version: '1.0.8',
    date: 'December 2026',
    notes: [
      'Make your own multireddits: New Multireddit in the subreddit list lets you name one and pick its subreddits.',
      'Edit a multireddit from its menu or the feed’s menu; deleting one now asks first.',
      'Add to Multireddit… in a subreddit’s menu adds it to any of your multireddits, or starts a new one.'
    ]
  },
  {
    version: '1.0.7',
    date: 'December 2026',
    notes: ['Leaving a subreddit works again (it failed with “Reddit answered 400”).']
  },
  {
    version: '1.0.6',
    date: 'November 2026',
    notes: ['Giphy GIFs play in comments instead of showing as a giphy.com link.']
  },
  {
    version: '1.0.5',
    date: 'November 2026',
    notes: [
      'GIFs in comments: Giphy GIFs and uploaded GIFs play right in the thread.',
      'A new App Icon picker, with icons grouped into packs.',
      '56 new app icons in nine packs: Frosted, Crystal, Moods, Remix, Dress-Up, Holidays, Two-Tone, Minimal and Pride.'
    ]
  },
  {
    version: '1.0.4',
    date: 'November 2026',
    notes: [
      'Summarize Comments on Mac and Windows: summaries written on your computer by the same free open-source model as on Android. The first time, it’s a one-time 1.1 GB download.',
      'Save Video on Mac and Windows keeps the sound of videos hosted on Reddit.',
      'Messages like “Image copied” show over the full-screen viewer.',
      'Summaries no longer quote upvote counts.'
    ]
  },
  {
    version: '1.0.3',
    date: 'November 2026',
    notes: [
      'Replying no longer closes the app on Android. If a page ever hits a problem, you get a screen to try again or report it instead.',
      'Writing a reply on phones: the text box fills the screen, the toolbar stays above the keyboard, and Send sits right above the keyboard.',
      'Save pictures and videos to your gallery from Share in the full-screen viewer. Videos from Reddit keep their sound.',
      'Swiping over the empty space in the viewer goes to the next or previous picture instead of closing it.',
      'Summarize Comments no longer gets stuck repeating a word, has a Stop button, and folds away when you tap its title.'
    ]
  },
  {
    version: '1.0.2',
    date: 'November 2026',
    notes: [
      'Summarize Comments (Android): a short summary of a post’s comments, written on your phone by a free open-source AI model. The first time, it’s a one-time 1.1 GB download.',
      'Swipe left or right in the full-screen viewer to go to the next or previous picture, video or post.',
      'Share from the full-screen viewer: the post’s link, or the picture or video itself.',
      'Turn your phone sideways while viewing pictures and videos.',
      'Open Reddit links in Apollo Delta: share a link to it, or turn on Open Reddit Links Here in Settings → General.',
      'New app icons: eight art styles and five new colours, in Settings → App Icon. Android now changes its icon too.'
    ]
  },
  {
    version: '1.0.1',
    date: 'November 2026',
    notes: [
      'Gallery View on phones: a picture no longer opens with the comments stuck open after you closed the viewer with the comments up.',
      'Send Feedback on phones: your description now reaches GitHub (the form opens in a browser tab inside the app, and the description is also copied).'
    ]
  },
  {
    version: '1.0.0',
    date: 'November 2026',
    notes: [
      'Apollo Delta: a Reddit client inspired by Apollo, for Mac, Windows and Android.',
      'No API key: sign in on Reddit itself and browse with that session.',
      'Feeds, comments, inbox, search, profiles, multireddits and favorites.',
      'Large and compact posts, galleries, videos, GIFs, inline media and rich link previews.',
      'New Comments Highlightifier, jump button, translation, saved categories, recently read.',
      'Themes, app icons, filters, tag filters, backup and restore, in-app updates.'
    ]
  }
]
