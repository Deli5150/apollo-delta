import { Ionicons } from '@expo/vector-icons'
import { useMemo, useState } from 'react'
import { Pressable, ScrollView, Text, View } from 'react-native'
import { loadSubs, useSubs } from '../lib/feeds'
import * as api from '../lib/reddit/api'
import type { Multi } from '../lib/reddit/types'
import { useStore } from '../lib/store'
import { fail } from './actions'
import { Avatar, Button, Field } from './kit'
import { closeSheet, confirm, showMenu, showSheet } from './overlays'
import { colors, fs, hexA } from './theme'
import { toast } from './toast'

// Making and editing multireddits: a name and the subreddits in it, picked from your subscriptions
// or typed. Opened as a sheet from the subreddit list and from a feed's menu.

const SUB_NAME = /^[a-z0-9_]{2,21}$/i

/** Opens the editor: a new multireddit (optionally starting with some subreddits) or an existing one. */
export function openMultiEditor(opts: { multi?: Multi; subreddits?: string[]; onDone?: (m: Multi) => void } = {}): void {
  showSheet(<MultiEditor {...opts} />)
}

function MultiEditor({ multi, subreddits, onDone }: { multi?: Multi; subreddits?: string[]; onDone?: (m: Multi) => void }) {
  const subs = useSubs((s) => s.subs)
  const nsfw = useStore((s) => s.settings.showNsfw)
  const [name, setName] = useState(multi?.displayName ?? '')
  const [picked, setPicked] = useState<string[]>(multi?.subreddits ?? subreddits ?? [])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)

  const has = (n: string) => picked.some((x) => x.toLowerCase() === n.toLowerCase())
  const toggle = (n: string) => setPicked((p) => (p.some((x) => x.toLowerCase() === n.toLowerCase()) ? p.filter((x) => x.toLowerCase() !== n.toLowerCase()) : [...p, n]))

  const f = q.trim().replace(/^\/?r\//i, '').toLowerCase()
  const choices = useMemo(() => subs.filter((s) => !s.isUser && (!s.nsfw || nsfw) && (!f || s.name.toLowerCase().includes(f))), [subs, nsfw, f])
  const typed = SUB_NAME.test(f) && !subs.some((s) => s.name.toLowerCase() === f) && !has(f) ? f : null

  const title = name.trim()
  const save = async () => {
    if (!title || busy) return
    setBusy(true)
    try {
      const m = multi ? await api.updateMulti(multi.path, title, picked) : await api.createMulti(title, picked)
      closeSheet()
      toast(multi ? 'Multireddit saved' : `Made ${m.displayName}`)
      void loadSubs(true)
      onDone?.(m)
    } catch (e) {
      setBusy(false)
      fail(e)
    }
  }

  const row = (key: string, label: string, on: boolean, onPress: () => void, icon?: string, sub?: string) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={label} style={({ pressed, hovered }: any) => ({ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: pressed ? colors.field : hovered ? hexA(colors.dark ? '#ffffff' : '#000000', 0.04) : 'transparent' })}>
      <Avatar uri={icon} name={label} size={26} />
      <View style={{ flex: 1 }}>
        <Text numberOfLines={1} style={{ color: colors.text, fontSize: fs(15) }}>
          {label}
        </Text>
        {sub && <Text style={{ color: colors.dim, fontSize: fs(12) }}>{sub}</Text>}
      </View>
      <Ionicons name={on ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={on ? colors.accentHi : colors.faint} />
    </Pressable>
  )

  return (
    <View style={{ backgroundColor: colors.cardHi, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <Text style={{ color: colors.text, fontWeight: '700', fontSize: fs(16), textAlign: 'center', paddingTop: 16, paddingBottom: 10 }}>{multi ? 'Edit Multireddit' : 'New Multireddit'}</Text>
      <View style={{ paddingHorizontal: 14, gap: 8 }}>
        <Field placeholder="Name" value={name} onChangeText={setName} maxLength={50} autoFocus={!multi} accessibilityLabel="Multireddit Name" onSubmitEditing={() => void save()} />
        {picked.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {picked.map((n) => (
              <Pressable key={n} onPress={() => toggle(n)} accessibilityLabel={`Remove r/${n}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 10, paddingRight: 6, height: 28, borderRadius: 14, backgroundColor: colors.accentSoft }}>
                <Text style={{ color: colors.accentHi, fontSize: fs(13), fontWeight: '600' }}>r/{n}</Text>
                <Ionicons name="close" size={14} color={colors.accentHi} />
              </Pressable>
            ))}
          </View>
        )}
        <Field icon="search" placeholder="Add subreddits" value={q} onChangeText={setQ} autoCapitalize="none" autoCorrect={false} accessibilityLabel="Add Subreddits" onSubmitEditing={() => typed && (toggle(typed), setQ(''))} />
      </View>
      <Text style={{ color: colors.dim, fontSize: fs(12), fontWeight: '700', paddingHorizontal: 16, paddingTop: 12, paddingBottom: 4, textTransform: 'uppercase', letterSpacing: 0.4 }}>
        {picked.length === 1 ? '1 subreddit' : `${picked.length} subreddits`}
      </Text>
      <ScrollView style={{ maxHeight: 300 }} keyboardShouldPersistTaps="handled">
        {typed && row(`typed-${typed}`, `r/${typed}`, false, () => (toggle(typed), setQ('')), undefined, 'Add this subreddit')}
        {choices.map((s) => row(s.name, s.name, has(s.name), () => toggle(s.name), s.icon))}
        {!typed && !choices.length && <Text style={{ color: colors.dim, fontSize: fs(13), padding: 16, textAlign: 'center' }}>{f ? 'Type a subreddit’s full name to add it.' : 'Type a subreddit’s name to add it.'}</Text>}
      </ScrollView>
      <View style={{ flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderColor: colors.separator }}>
        <Button title="Cancel" kind="secondary" onPress={closeSheet} style={{ flex: 1 }} />
        <Button title={multi ? 'Save' : 'Create'} onPress={() => void save()} disabled={!title} loading={busy} style={{ flex: 1 }} />
      </View>
    </View>
  )
}

/** A multireddit's menu: open, edit, delete. */
export function multiMenu(m: Multi, open: () => void): void {
  showMenu(m.displayName, [
    { label: 'Open', onPress: open },
    { label: 'Edit Multireddit', onPress: () => openMultiEditor({ multi: m }) },
    {
      label: 'Delete Multireddit',
      destructive: true,
      onPress: () =>
        confirm(`Delete ${m.displayName}?`, 'This removes it from your Reddit account. The subreddits in it stay as they are.', 'Delete', () =>
          void api
            .deleteMulti(m.path)
            .then(() => (toast('Deleted'), void loadSubs(true)))
            .catch(fail)
        )
    }
  ])
}

/** "Add to Multireddit": your multireddits (ticked when the subreddit is in one), plus a new one. */
export function addToMultiMenu(sr: string): void {
  const multis = useSubs.getState().multis
  const inIt = (m: Multi) => m.subreddits.some((x) => x.toLowerCase() === sr.toLowerCase())
  showMenu(
    `Add r/${sr} to…`,
    [
      ...multis.map((m) => ({
        label: m.displayName,
        sub: inIt(m) ? 'Tap to remove' : `${m.subreddits.length} subreddits`,
        selected: inIt(m),
        onPress: () =>
          void (inIt(m) ? api.removeFromMulti(m.path, sr) : api.addToMulti(m.path, sr))
            .then(() => (toast(inIt(m) ? `Removed from ${m.displayName}` : `Added to ${m.displayName}`), void loadSubs(true)))
            .catch(fail)
      })),
      { label: 'New Multireddit…', onPress: () => openMultiEditor({ subreddits: [sr] }) }
    ]
  )
}
