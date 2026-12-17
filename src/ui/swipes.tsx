import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { useEffect, useRef, type ReactNode } from 'react'
import { Platform, useWindowDimensions, View } from 'react-native'
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler'
import Animated, { interpolateColor, useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useShallow } from 'zustand/react/shallow'
import { useStore, type CommentSwipe } from '../lib/store'
import { colors, hexA } from './theme'

// Two-stage swipes on a comment, like Apollo: swipe a little for one action, further for another,
// each way. The row slides with your finger over a coloured strip that shows the action you'll get
// (and changes colour, with a tick of haptics, as you pass each stage). Phones swipe with a finger;
// on desktop a sideways two-finger scroll on a trackpad does the same. Settings → Gestures.

export const SWIPE_ACTIONS: Record<CommentSwipe, { label: string; icon: keyof typeof Ionicons.glyphMap; color: () => string }> = {
  none: { label: 'Nothing', icon: 'remove', color: () => colors.field },
  upvote: { label: 'Upvote', icon: 'arrow-up', color: () => colors.upvote },
  downvote: { label: 'Downvote', icon: 'arrow-down', color: () => colors.downvote },
  reply: { label: 'Reply', icon: 'arrow-undo', color: () => colors.accent },
  save: { label: 'Save', icon: 'bookmark', color: () => colors.success },
  collapse: { label: 'Collapse', icon: 'chevron-collapse', color: () => '#8a98ad' },
  share: { label: 'Share', icon: 'share-outline', color: () => '#0a9cf5' },
  menu: { label: 'More Options', icon: 'ellipsis-horizontal', color: () => '#6b7080' }
}

/** Swipes start this far in from either side; nearer the sides they belong to the page (EdgeSwipes). */
export const EDGE_ZONE = 44
/** Where the first action starts. The second is further: see farFor. */
export const NEAR = 64
export const farFor = (width: number) => Math.max(150, Math.min(width * 0.42, 230))
const SPRING = { damping: 24, stiffness: 260, mass: 0.7 }

/** Which stage a slide of x reaches: negative for leftward swipes, 0 for none. */
function stageAt(x: number, l1: boolean, l2: boolean, r1: boolean, r2: boolean, far: number): number {
  'worklet'
  const d = Math.abs(x)
  const [a1, a2] = x < 0 ? [l1, l2] : [r1, r2]
  const st = a2 && d >= far ? 2 : a1 && d >= NEAR ? 1 : 0
  return x < 0 ? -st : st
}

/** How far the row moves for a swipe of t: freely up to the last stage, then with resistance. */
function slide(t: number, left: boolean, right: boolean, far: number): number {
  'worklet'
  if ((t < 0 && !left) || (t > 0 && !right)) return t * 0.12
  const max = far + 24
  const d = Math.abs(t)
  const x = d <= max ? d : max + (d - max) * 0.25
  return t < 0 ? -x : x
}

function tick(stage: number) {
  if (!useStore.getState().settings.swipeHaptics || Platform.OS === 'web') return
  if (Math.abs(stage) === 2) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
  else if (stage !== 0) void Haptics.selectionAsync()
}

export function useCommentSwipes() {
  return useStore(useShallow((s) => ({ l1: s.settings.swipeCommentLeft, l2: s.settings.swipeCommentLeftFar, r1: s.settings.swipeCommentRight, r2: s.settings.swipeCommentRightFar })))
}

/** One side's icon: tinted on the pale strip before the first stage, white once the strip fills. */
function SideIcon({ action, side, stage, tx, which, lead }: { action: CommentSwipe; side: 'left' | 'right'; stage: SharedValue<number>; tx: SharedValue<number>; which: 1 | 2; lead: boolean }) {
  const info = SWIPE_ACTIONS[action]
  const sign = side === 'left' ? -1 : 1
  const pop = useSharedValue(1)
  useAnimatedReaction(
    () => stage.value,
    (now, before) => {
      if (now !== before && now === sign * which) pop.value = withSequence(withTiming(1.28, { duration: 90 }), withSpring(1, SPRING))
    }
  )
  const tinted = useAnimatedStyle(() => {
    const mine = Math.sign(tx.value) === sign
    return { opacity: lead && mine && stage.value === 0 ? Math.min(1, Math.abs(tx.value) / NEAR) : 0, transform: [{ scale: 0.7 + 0.3 * Math.min(1, Math.abs(tx.value) / NEAR) }] }
  })
  const white = useAnimatedStyle(() => {
    const mine = Math.sign(tx.value) === sign || Math.sign(stage.value) === sign
    const st = Math.abs(stage.value)
    return { opacity: withTiming(mine && st === which ? 1 : 0, { duration: 110 }), transform: [{ scale: pop.value }] }
  })
  if (action === 'none') return null
  const pos = side === 'left' ? { right: 22 } : { left: 22 }
  return (
    <>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', ...pos }, tinted]}>
        <Ionicons name={info.icon} size={24} color={info.color()} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, justifyContent: 'center', ...pos }, white]}>
        <Ionicons name={info.icon} size={24} color="#fff" />
      </Animated.View>
    </>
  )
}

/** A row that can be swiped (see the top of this file); `onAction` gets the action to run. */
export function SwipeRow({ children, onAction, disabled }: { children: ReactNode; onAction: (a: CommentSwipe) => void; disabled?: boolean }) {
  const { l1, l2, r1, r2 } = useCommentSwipes()
  const { width } = useWindowDimensions()
  const far = farFor(width)
  const tx = useSharedValue(0)
  const stage = useSharedValue(0)
  const has = { l1: l1 !== 'none', l2: l2 !== 'none', r1: r1 !== 'none', r2: r2 !== 'none' }
  const left = has.l1 || has.l2
  const right = has.r1 || has.r2
  const fire = (st: number) => onAction(st < 0 ? (st === -2 ? l2 : l1) : st === 2 ? r2 : r1)

  const pan = usePanGesture({
    enabled: Platform.OS !== 'web' && !disabled && (left || right),
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    // Only from the middle of the row: the sides are for the page's own swipes.
    hitSlop: { left: -EDGE_ZONE, right: -EDGE_ZONE },
    onUpdate: (e) => {
      'worklet'
      const x = slide(e.translationX, left, right, far)
      tx.value = x
      const st = stageAt(x, has.l1, has.l2, has.r1, has.r2, far)
      if (st !== stage.value) {
        if (Math.abs(st) > Math.abs(stage.value)) scheduleOnRN(tick, st)
        stage.value = st
      }
    },
    onFinalize: () => {
      'worklet'
      const st = stage.value
      if (st !== 0) scheduleOnRN(fire, st)
      tx.value = withSpring(0, SPRING, (done) => {
        if (done) stage.value = 0
      })
    }
  })

  // Desktop: a sideways two-finger scroll (trackpad). It ends when the scrolling stops; the
  // trackpad's coasting afterwards is ignored until it settles.
  const box = useRef<any>(null)
  const latest = useRef({ left, right, has, far, fire })
  latest.current = { left, right, has, far, fire }
  useEffect(() => {
    if (Platform.OS !== 'web' || disabled) return
    const el = box.current as unknown as HTMLElement | null
    if (!el?.addEventListener) return
    let acc = 0
    let end: ReturnType<typeof setTimeout> | undefined
    let quiet: ReturnType<typeof setTimeout> | undefined
    let resting = false
    const finish = () => {
      const st = stage.value
      if (st !== 0) latest.current.fire(st)
      tx.value = withSpring(0, SPRING, (done) => {
        if (done) stage.value = 0
      })
      acc = 0
      resting = true
      quiet = setTimeout(() => (resting = false), 250)
    }
    const onWheel = (e: WheelEvent) => {
      const { left: L, right: R, has: h, far: F } = latest.current
      if (resting) {
        clearTimeout(quiet)
        quiet = setTimeout(() => (resting = false), 250)
        return
      }
      if (acc === 0 && Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 1.5) return
      if (!L && !R) return
      acc -= e.deltaX
      const x = slide(acc, L, R, F)
      tx.value = x
      const st = stageAt(x, h.l1, h.l2, h.r1, h.r2, F)
      if (st !== stage.value) stage.value = st
      clearTimeout(end)
      end = setTimeout(finish, 140)
    }
    el.addEventListener('wheel', onWheel, { passive: true })
    return () => {
      el.removeEventListener('wheel', onWheel)
      clearTimeout(end)
      clearTimeout(quiet)
    }
  }, [disabled, stage, tx])

  const p = useDerivedValue(() => withTiming(Math.abs(stage.value), { duration: 140 }))
  const cl = [hexA(SWIPE_ACTIONS[l1 === 'none' ? l2 : l1].color(), 0.16), SWIPE_ACTIONS[l1].color(), SWIPE_ACTIONS[l2].color()]
  const cr = [hexA(SWIPE_ACTIONS[r1 === 'none' ? r2 : r1].color(), 0.16), SWIPE_ACTIONS[r1].color(), SWIPE_ACTIONS[r2].color()]
  const strip = useAnimatedStyle(() => ({
    opacity: tx.value === 0 && stage.value === 0 ? 0 : 1,
    backgroundColor: interpolateColor(p.value, [0, 1, 2], tx.value < 0 || stage.value < 0 ? cl : cr)
  }))
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }] }))

  return (
    <GestureDetector gesture={pan}>
      <View ref={box} collapsable={false} style={{ overflow: 'hidden' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, strip]}>
          <SideIcon action={l1} side="left" stage={stage} tx={tx} which={1} lead />
          <SideIcon action={l2} side="left" stage={stage} tx={tx} which={2} lead={!has.l1} />
          <SideIcon action={r1} side="right" stage={stage} tx={tx} which={1} lead />
          <SideIcon action={r2} side="right" stage={stage} tx={tx} which={2} lead={!has.r1} />
        </Animated.View>
        <Animated.View style={row}>{children}</Animated.View>
      </View>
    </GestureDetector>
  )
}
