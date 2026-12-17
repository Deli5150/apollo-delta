import { createContext } from 'react'
import { create } from 'zustand'
import type { usePanGesture } from 'react-native-gesture-handler'

type AnyGesture = ReturnType<typeof usePanGesture>

/**
 * Home's swipe-right-for-subreddits gesture (EdgeSwipes), so sideways scrollers on Home (gallery
 * strips) can take precedence over it: a swipe on a gallery pages the gallery.
 */
/** The subreddit drawer (EdgeSwipes). open: settled open. showing: on screen at all. */
export const useDrawer = create<{ open: boolean; mounted: boolean; showing: boolean }>(() => ({ open: false, mounted: false, showing: false }))

export const HomeSwipe = createContext<AnyGesture | undefined>(undefined)
