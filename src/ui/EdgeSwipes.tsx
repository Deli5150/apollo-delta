import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useEffect, useState, type ReactNode } from 'react'
import { Pressable, useWindowDimensions, View } from 'react-native'
import { GestureDetector, useExclusiveGestures, usePanGesture } from 'react-native-gesture-handler'
import Animated, { makeMutable, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useTab } from '../lib/layout'
import { useStore } from '../lib/store'
import { go, nav } from '../nav'
import { SubredditList } from '../screens/Subreddits'
import { HomeSwipe, useDrawer } from './homeSwipe'
import { EDGE_ZONE } from './swipes'
import { Screen } from './kit'
import { colors } from './theme'

// Page swipes (phones): on Home, swiping right from anywhere pulls out the subreddit list as a
// drawer that follows your finger (user's request: not just from the edge). From the right side of
// any other page goes back, with an arrow that grows from the edge until it's far enough (let go
// before that and nothing happens); Android's own back gesture owns the outermost few millimetres,
// so that one starts a little further in. Settings → Gestures.
//
// Smoothness: the drawer is built ahead of time (not in the middle of the first swipe), drawn as
// one cached layer while it moves, and the frosted dock (whose blur is redone on every frame
// anything moves) steps aside while the drawer is out; it's under the shade then anyway.

const SIDE = EDGE_ZONE + 24
const BACK_DISTANCE = 110
const SPRING = { damping: 26, stiffness: 240, mass: 0.8 }

/** 0 = closed, 1 = open; animated by drags and by openDrawer/closeDrawer. */
const drawer = makeMutable(0)
export { useDrawer }

const hidden = () => useDrawer.setState({ showing: false })
const show = () => !useDrawer.getState().showing && useDrawer.setState({ showing: true, mounted: true })

/** Springs the drawer open or shut (keeping the speed of the finger that let go of it). */
function springTo(open: boolean, velocity = 0) {
  'worklet'
  drawer.value = withSpring(open ? 1 : 0, { ...SPRING, velocity }, (done) => {
    if (done && !open) scheduleOnRN(hidden)
  })
}

export function openDrawer(): void {
  useDrawer.setState({ open: true, mounted: true, showing: true })
  springTo(true)
}

export function closeDrawer(): void {
  useDrawer.setState({ open: false })
  springTo(false)
}

const settle = (open: boolean) => useDrawer.setState({ open, mounted: true })
const goBack = () => nav.isReady() && nav.canGoBack() && nav.goBack()
const buzz = () => useStore.getState().settings.swipeHaptics && void Haptics.selectionAsync()

/** Whether there's a page open over the tabs. */
function useDepth(): number {
  const [depth, setDepth] = useState(0)
  useEffect(() => {
    const read = () => setDepth(nav.isReady() ? (nav.getRootState()?.index ?? 0) : 0)
    read()
    return nav.addListener('state', read)
  }, [])
  return depth
}

export function EdgeSwipes({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions()
  const left = useStore((s) => s.settings.swipeLeftEdge)
  const right = useStore((s) => s.settings.swipeRightEdge)
  const tab = useTab((s) => s.tab)
  const depth = useDepth()
  const open = useDrawer((s) => s.open)
  const dw = Math.min(width * 0.86, 380)
  const home = tab === 'posts' && depth === 0
  const back = useSharedValue(0)
  const backY = useSharedValue(0)
  const armed = useSharedValue(false)

  // Build the drawer once the app has settled, so the first swipe doesn't wait for it.
  useEffect(() => {
    const t = setTimeout(() => useDrawer.setState({ mounted: true }), 2500)
    return () => clearTimeout(t)
  }, [])

  // From anywhere on Home, rightwards only; a mostly-vertical drag stays a scroll.
  const fromLeft = usePanGesture({
    enabled: left === 'subreddits' && home && !open,
    activeOffsetX: 18,
    failOffsetY: [-14, 14],
    onActivate: () => {
      'worklet'
      scheduleOnRN(show)
    },
    onUpdate: (e) => {
      'worklet'
      // The drawer's edge moves with the finger from where the swipe started.
      drawer.value = Math.min(1, Math.max(0, (e.translationX - 18) / dw))
    },
    onDeactivate: (e) => {
      'worklet'
      // Easy to open: a quarter of the way out, or any flick to the right.
      const keep = (drawer.value > 0.25 && e.velocityX > -300) || e.velocityX > 350
      springTo(keep, e.velocityX / dw)
      scheduleOnRN(settle, keep)
    }
  })

  const fromRight = usePanGesture({
    enabled: right === 'back' && depth > 0 && !open,
    hitSlop: { right: 0, width: SIDE },
    activeOffsetX: -12,
    failOffsetY: [-16, 16],
    onActivate: (e) => {
      'worklet'
      backY.value = e.absoluteY
      armed.value = false
    },
    onUpdate: (e) => {
      'worklet'
      back.value = Math.max(0, -e.translationX) / BACK_DISTANCE
      const now = back.value >= 1
      if (now && !armed.value) scheduleOnRN(buzz)
      armed.value = now
    },
    onDeactivate: () => {
      'worklet'
      if (back.value >= 1) scheduleOnRN(goBack)
      back.value = withTiming(0, { duration: 180 })
      armed.value = false
    }
  })

  const gesture = useExclusiveGestures(fromLeft, fromRight)
  const arrow = useAnimatedStyle(() => {
    const p = Math.min(back.value, 1.15)
    return {
      opacity: Math.min(1, p * 2),
      top: backY.value - 24,
      transform: [{ translateX: 56 - p * 72 }, { scale: armed.value ? withSpring(1.12, SPRING) : withSpring(0.85 + 0.15 * Math.min(p, 1), SPRING) }],
      backgroundColor: armed.value ? colors.accent : colors.cardHi
    }
  })

  return (
    <View style={{ flex: 1 }}>
      <GestureDetector gesture={gesture}>
        <View collapsable={false} style={{ flex: 1 }}>
          <HomeSwipe.Provider value={home ? fromLeft : undefined}>{children}</HomeSwipe.Provider>
        </View>
      </GestureDetector>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: 0, width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 }, arrow]}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </Animated.View>
    </View>
  )
}

/** The subreddit list as a drawer from the left (phones). Picking a feed opens it. */
export function SubredditDrawer() {
  const { width } = useWindowDimensions()
  const { open, mounted } = useDrawer()
  const dw = Math.min(width * 0.86, 380)

  // Swiping it back to the left closes it (from anywhere on it or the dimmed page beside it).
  const close = usePanGesture({
    enabled: open,
    activeOffsetX: -12,
    failOffsetY: [-16, 16],
    onUpdate: (e) => {
      'worklet'
      drawer.value = Math.min(1, Math.max(0, 1 + e.translationX / dw))
    },
    onDeactivate: (e) => {
      'worklet'
      const keep = drawer.value > 0.6 && e.velocityX > -500
      springTo(keep, e.velocityX / dw)
      scheduleOnRN(settle, keep)
    }
  })

  const shade = useAnimatedStyle(() => ({ opacity: drawer.value * 0.5 }))
  const panel = useAnimatedStyle(() => ({ transform: [{ translateX: (drawer.value - 1) * dw }], shadowOpacity: drawer.value * 0.35 }))
  if (!mounted) return null
  return (
    <GestureDetector gesture={close}>
      <View collapsable={false} pointerEvents={open ? 'auto' : 'none'} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
        <Animated.View style={[{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#000' }, shade]}>
          <Pressable style={{ flex: 1 }} onPress={closeDrawer} accessibilityLabel="Close Subreddits" />
        </Animated.View>
        <Animated.View renderToHardwareTextureAndroid={!open} style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: dw, backgroundColor: colors.bg, shadowColor: '#000', shadowRadius: 16, shadowOffset: { width: 4, height: 0 }, elevation: 16, borderTopRightRadius: 18, borderBottomRightRadius: 18, overflow: 'hidden' }, panel]}>
          <Screen>
            <SubredditList
              onPick={(feed) => {
                closeDrawer()
                go('Feed', { feed })
              }}
            />
          </Screen>
        </Animated.View>
      </View>
    </GestureDetector>
  )
}
