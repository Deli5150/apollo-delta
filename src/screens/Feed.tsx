import { Ionicons } from '@expo/vector-icons'
import { Image } from 'expo-image'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, ScrollView, Text, View, type LayoutChangeEvent } from 'react-native'
import { create } from 'zustand'
import { useShallow } from 'zustand/react/shallow'
import { feedTitle, initialSort, isSubreddit, rememberSort, setSubscribed, SORTS, TIMES, useSubs } from '../lib/feeds'
import { keep } from '../lib/filters'
import { compact } from '../lib/format'
import { useWide, useDockSpace } from '../lib/layout'
import * as api from '../lib/reddit/api'
import { RedditError, useSession } from '../lib/reddit/transport'
import type { Post, Sort, Subreddit, TimeRange } from '../lib/reddit/types'
import { cacheGet, cacheSet } from '../lib/storage'
import { isFavorite, markRead, toggleFavorite, useStore, visitSubreddit } from '../lib/store'
import { go } from '../nav'
import { fail } from '../ui/actions'
import { Avatar, Button, Empty, ErrorView, Header, IconButton, Loading } from '../ui/kit'
import { addToMultiMenu, openMultiEditor } from '../ui/MultiEditor'
import { showMenu } from '../ui/overlays'
import { OnScreenContext, useOnScreenTracking } from '../ui/media'
import { PostCard } from '../ui/PostCard'
import { SignInButtons } from '../ui/SignIn'
import { colors, fs, hexA, MAX_WIDTH } from '../ui/theme'
import { toast } from '../ui/toast'

// A feed of posts: Home, Popular, All, a subreddit, several, or a multireddit.

export function SubredditHeader({ sr, onAbout }: { sr: Subreddit; onAbout: () => void }) {
  const [subscribed, setSub] = useState(sr.subscribed)
  const favorites = useStore((s) => s.favorites)
  const fav = isFavorite(favorites, sr.name)
  useEffect(() => setSub(sr.subscribed), [sr.subscribed])
  const toggle = async () => {
    const on = !subscribed
    setSub(on)
    try {
      await api.subscribe(sr.name, on)
      setSubscribed(sr, on)
      toast(on ? `Subscribed to r/${sr.name}` : `Left r/${sr.name}`)
    } catch (e) {
      setSub(!on)
      fail(e)
    }
  }
  return (
    <View style={{ backgroundColor: colors.card, marginBottom: 8 }}>
      {sr.banner ? <Image source={{ uri: sr.banner }} style={{ height: 96, backgroundColor: sr.color ?? colors.accentSoft }} contentFit="cover" /> : <View style={{ height: 56, backgroundColor: sr.color ?? colors.accentSoft }} />}
      <View style={{ paddingHorizontal: 14, paddingBottom: 12, flexDirection: 'row', alignItems: 'flex-end', gap: 12, marginTop: -24 }}>
        <View style={{ borderRadius: 32, borderWidth: 3, borderColor: colors.card }}>
          <Avatar uri={sr.icon} name={sr.name} size={58} />
        </View>
        <View style={{ flex: 1, paddingBottom: 2 }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: fs(19), fontWeight: '800' }}>
            r/{sr.name}
          </Text>
          <Text style={{ color: colors.dim, fontSize: fs(12.5) }}>
            {compact(sr.subscribers)} members{sr.active ? ` · ${compact(sr.active)} online` : ''}
          </Text>
        </View>
        <IconButton icon={fav ? 'star' : 'star-outline'} label={fav ? 'Remove from Favorites' : 'Add to Favorites'} color={fav ? '#f5b83d' : colors.dim} onPress={() => toggleFavorite(sr.name)} />
        <IconButton icon="information-circle-outline" label="About" onPress={onAbout} />
        <Button title={subscribed ? 'Joined' : 'Join'} kind={subscribed ? 'secondary' : 'primary'} onPress={() => void toggle()} style={{ height: 34, paddingHorizontal: 14 }} />
      </View>
      {sr.publicDescription ? (
        <Text numberOfLines={2} style={{ color: colors.dim, fontSize: fs(13.5), paddingHorizontal: 14, paddingBottom: 12, marginTop: -4 }}>
          {sr.publicDescription}
        </Text>
      ) : null}
    </View>
  )
}

/** A subreddit's flairs as a row of chips: All, then each flair; picking one shows only its posts. */
function FlairBar({ flairs, selected, onPick }: { flairs: api.FlairChoice[]; selected: api.FlairChoice | null; onPick: (f: api.FlairChoice | null) => void }) {
  const chip = (key: string, label: string, on: boolean, onPress: () => void, dot?: string) => (
    <Pressable
      key={key}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={key === 'all' ? 'All Flairs' : `Flair ${label}`}
      style={({ pressed, hovered }: any) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 32,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: on ? colors.accentHi : colors.border,
        backgroundColor: on ? colors.accentSoft : pressed || hovered ? hexA(colors.dark ? '#ffffff' : '#000000', 0.06) : 'transparent'
      })}
    >
      {on ? <Ionicons name="checkmark" size={15} color={colors.accentHi} /> : dot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} /> : null}
      <Text numberOfLines={1} style={{ color: on ? colors.accentHi : colors.text, fontSize: fs(13.5), fontWeight: '600', maxWidth: 220 }}>
        {label}
      </Text>
    </Pressable>
  )
  const chips = [
    <Ionicons key="icon" name="filter" size={17} color={colors.dim} style={{ marginRight: 2 }} />,
    chip('all', 'All', !selected, () => onPick(null)),
    ...flairs.map((f) => {
      const on = selected?.query === f.query
      return chip(f.query, f.flair.text, on, () => onPick(on ? null : f), f.flair.bg && f.flair.bg !== 'transparent' ? f.flair.bg : undefined)
    })
  ]
  const box = { backgroundColor: colors.card, marginTop: -8, marginBottom: 8 }
  // Phones swipe through one row; desktop wraps them (a mouse wheel can't scroll sideways).
  if (Platform.OS === 'web') return <View style={{ ...box, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingBottom: 12 }}>{chips}</View>
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingBottom: 12 }} style={box}>
      {chips}
    </ScrollView>
  )
}

/** Asks an open feed to go back to the top and load fresh posts (tapping Posts or Home again). */
const useRefreshAsk = create<{ feed: string; n: number }>(() => ({ feed: '', n: 0 }))
export const refreshFeed = (feed: string) => useRefreshAsk.setState((s) => ({ feed, n: s.n + 1 }))

interface FeedProps {
  feed: string
  onOpen: (p: Post) => void
  selected?: string | null
  /** Shown at the top-left (the sidebar toggle in the three-pane layout). */
  left?: React.ReactNode
  showBack?: boolean
}

const cacheKey = (account: string | null, feed: string, sort: Sort, time: TimeRange, flair?: string) => `feed-${account}-${feed || 'home'}-${sort}-${time}${flair ? `-flair-${flair}` : ''}`.toLowerCase()

export function Feed({ feed, onOpen, selected, left, showBack }: FeedProps) {
  const account = useSession((s) => s.current)
  const s = useStore(useShallow((x) => ({ settings: x.settings, read: x.read, postSize: x.settings.postSize })))
  const [{ sort, time }, setSortState] = useState(() => initialSort(feed))
  const [items, setItems] = useState<Post[]>([])
  const [after, setAfter] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<RedditError | null>(null)
  const [sr, setSr] = useState<Subreddit | null>(null)
  const [flairs, setFlairs] = useState<api.FlairChoice[]>([])
  const [flair, setFlair] = useState<api.FlairChoice | null>(null)
  const [width, setWidth] = useState(600)
  const req = useRef(0)
  const list = useRef<FlatList<Post>>(null)
  const dock = useDockSpace()
  const onScreen = useOnScreenTracking()
  const wide = useWide()
  const sub = isSubreddit(feed)
  // Your own multireddit (others' can be read but not changed).
  const myMulti = useSubs((x) => (feed.startsWith('/user/') ? x.multis.find((m) => m.path.replace(/\/$/, '').toLowerCase() === feed.toLowerCase().replace(/\/$/, '')) : undefined))

  const load = useCallback(
    async (more: boolean, nextAfter: string | null = null) => {
      const id = ++req.current
      if (!more) setError(null)
      try {
        let page = flair && sub ? await api.flairFeed(feed, flair, sort, time, more ? nextAfter : null) : await api.feed(feed, sort, time, more ? nextAfter : null)
        // A flair page can come back empty after leaving out loose matches: read on a little.
        for (let i = 0; flair && sub && !page.items.length && page.after && i < 3; i++) page = await api.flairFeed(feed, flair, sort, time, page.after)
        if (id !== req.current) return
        setItems((prev) => {
          if (!more) return page.items
          const seen = new Set(prev.map((p) => p.name))
          return [...prev, ...page.items.filter((p) => !seen.has(p.name))]
        })
        setAfter(page.after)
        if (!more) void cacheSet(cacheKey(account, feed, sort, time, flair?.query), JSON.stringify(page))
      } catch (e) {
        if (id === req.current) setError(e as RedditError)
      } finally {
        if (id === req.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [feed, sort, time, account, flair, sub]
  )

  // A feed opens with its cached first page (if any) while the fresh one loads.
  useEffect(() => {
    let live = true
    setLoading(true)
    setItems([])
    setAfter(null)
    void cacheGet(cacheKey(account, feed, sort, time, flair?.query)).then((c) => {
      if (!live || !c) return
      try {
        const page = JSON.parse(c)
        setItems((cur) => (cur.length ? cur : page.items))
      } catch {}
    })
    if (account) void load(false)
    else setLoading(false)
    return () => {
      live = false
    }
  }, [load, account])

  useEffect(() => {
    setSr(null)
    setFlairs([])
    setFlair(null)
    if (!sub || !account) return
    visitSubreddit(feed)
    let live = true
    api
      .about(feed)
      .then((x) => live && setSr(x))
      .catch(() => {})
    void api.subredditFlairs(feed).then((x) => live && setFlairs(x))
    return () => {
      live = false
    }
  }, [feed, account, sub])

  const shown = useMemo(() => items.filter((p) => keep(p, s.settings, feed, s.read)), [items, s.settings, feed, s.read])

  const setSort = (next: Sort, nextTime: TimeRange = time) => {
    setSortState({ sort: next, time: nextTime })
    rememberSort(feed, next, nextTime)
    list.current?.scrollToOffset({ offset: 0, animated: false })
  }

  const pickFlair = (f: api.FlairChoice | null) => {
    setFlair(f)
    list.current?.scrollToOffset({ offset: 0, animated: false })
  }

  const sortMenu = () =>
    showMenu(
      'Sort Posts',
      SORTS.filter((o) => o.value !== 'best' || !feed || feed === 'popular').map((o) => ({
        label: o.label,
        selected: o.value === sort,
        onPress: () =>
          o.value === 'top' || o.value === 'controversial'
            ? setTimeout(() => showMenu(`${o.label} Posts From`, TIMES.map((t) => ({ label: t.label, selected: o.value === sort && t.value === time, onPress: () => setSort(o.value, t.value) }))), 10)
            : setSort(o.value)
      }))
    )

  const moreMenu = () =>
    showMenu(feedTitle(feed), [
      { label: s.postSize === 'large' ? 'Compact Posts' : 'Large Posts', onPress: () => useStore.getState().set('postSize', s.postSize === 'large' ? 'compact' : 'large') },
      { label: 'Gallery View', onPress: () => go('Gallery', { feed }) },
      // Subreddits have it as a button in the header.
      ...(sub ? [] : [{ label: 'Search This Feed', onPress: () => go('SettingsPage', { page: `search:${feed}` }) }]),
      ...(sub ? [{ label: 'New Post', onPress: () => go('Compose', { mode: 'post', sr: feed }) }, { label: 'About & Rules', onPress: () => go('About', { sr: feed }) }, { label: 'Wiki', onPress: () => go('Wiki', { sr: feed }) }] : []),
      ...(sub ? [{ label: 'Add to Multireddit…', onPress: () => addToMultiMenu(feed) }] : []),
      ...(myMulti ? [{ label: 'Edit Multireddit', onPress: () => openMultiEditor({ multi: myMulti }) }] : []),
      { label: s.settings.hideReadPosts ? 'Show Read Posts' : 'Hide Read Posts', onPress: () => useStore.getState().set('hideReadPosts', !s.settings.hideReadPosts) },
      { label: 'Refresh', onPress: () => void refresh() }
    ])

  const refresh = async () => {
    setRefreshing(true)
    await load(false)
  }

  const refreshRef = useRef(refresh)
  refreshRef.current = refresh
  useEffect(
    () =>
      useRefreshAsk.subscribe((ask, prev) => {
        if (ask.n === prev.n || ask.feed.toLowerCase() !== feed.toLowerCase()) return
        list.current?.scrollToOffset({ offset: 0, animated: true })
        void refreshRef.current()
      }),
    [feed]
  )

  const open = useCallback(
    (p: Post) => {
      if (useStore.getState().settings.markReadOnOpen) markRead(p)
      onOpen(p)
    },
    [onOpen]
  )

  const sortLabel = SORTS.find((o) => o.value === sort)?.label ?? sort
  const timeLabel = sort === 'top' || sort === 'controversial' ? ` · ${TIMES.find((t) => t.value === time)?.label}` : ''

  const header = (
    <Header
      showBack={showBack}
      left={left}
      center={
        <Pressable onPress={sortMenu} style={{ alignSelf: 'flex-start' }}>
          <Text numberOfLines={1} style={{ color: colors.text, fontSize: fs(17), fontWeight: '700' }}>
            {feedTitle(feed)}
          </Text>
          <Text style={{ color: colors.dim, fontSize: fs(12) }}>
            {sortLabel}
            {timeLabel}
            {flair ? ` · ${flair.flair.text}` : ''} <Ionicons name="chevron-down" size={11} color={colors.dim} />
          </Text>
        </Pressable>
      }
      right={
        <View style={{ flexDirection: 'row' }}>
          {sub && <IconButton icon="search" label={`Search r/${feed}`} onPress={() => go('SettingsPage', { page: `search:${feed}` })} />}
          <IconButton icon="swap-vertical" menu label="Sort" onPress={sortMenu} />
          {sub && <IconButton icon="create-outline" label="New Post" onPress={() => go('Compose', { mode: 'post', sr: feed })} />}
          {Platform.OS === 'web' && <IconButton icon="refresh" label="Refresh" onPress={() => void refresh()} />}
          <IconButton icon="ellipsis-horizontal" menu label="More" onPress={moreMenu} />
        </View>
      }
    />
  )

  if (!account)
    return (
      <View style={{ flex: 1 }}>
        {header}
        <Empty icon="person-circle-outline" title="Sign in to Reddit" text="Apollo Delta reads Reddit through your own signed-in session, so no API key is needed." action={<SignInButtons />} />
      </View>
    )

  return (
    <OnScreenContext.Provider value={onScreen.store}>
    <View style={{ flex: 1 }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {header}
      <FlatList
        ref={list}
        data={shown}
        contentContainerStyle={{ paddingBottom: dock }}
        {...onScreen.props}
        keyExtractor={(p) => p.name}
        renderItem={({ item }) => (
          <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
            <PostCard post={item} showSubreddit={!sub} width={Math.min(width, MAX_WIDTH)} selected={selected === item.name} onOpen={open} />
          </View>
        )}
        ListHeaderComponent={
          sr ? (
            <View style={{ width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center' }}>
              <SubredditHeader sr={sr} onAbout={() => go('About', { sr: sr.name })} />
              {flairs.length > 0 && <FlairBar flairs={flairs} selected={flair} onPick={pickFlair} />}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          loading ? <Loading /> : error ? <ErrorView error={error.message} onRetry={() => (setLoading(true), void load(false))} /> : <Empty icon="file-tray-outline" title="No posts" text={items.length ? 'Your filters hid every post here.' : flair ? `Nothing with the ${flair.flair.text} flair turned up.` : undefined} />
        }
        ListFooterComponent={
          shown.length && after ? (
            <View style={{ padding: 20 }}>
              <ActivityIndicator color={colors.accentHi} />
            </View>
          ) : error && shown.length ? (
            <ErrorView error={error.message} onRetry={() => void load(true, after)} />
          ) : undefined
        }
        onEndReached={() => after && !error && void load(true, after)}
        onEndReachedThreshold={1.5}
        refreshControl={Platform.OS === 'web' ? undefined : <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.accentHi} />}
        initialNumToRender={4}
        maxToRenderPerBatch={3}
        updateCellsBatchingPeriod={60}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
      />
    </View>
    </OnScreenContext.Provider>
  )
}
