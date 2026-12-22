import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import messageService from '../services/messageService'

const POLL_INTERVAL_MS = 5000

const formatBubbleTime = (isoDate) => {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export default function ChatScreen({ route }) {
  const { conversationId, otherUsername } = route?.params || {}
  const { user } = useAuth()
  const insets = useSafeAreaInsets()

  const [messages, setMessages] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [sendError, setSendError] = useState(null)
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [androidKeyboardOffset, setAndroidKeyboardOffset] = useState(0)

  const listRef = useRef(null)
  const rootRef = useRef(null)
  const prevCountRef = useRef(0)
  const isSendingRef = useRef(false)
  const settleTimerRef = useRef(null)

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined

    const updateOffset = (event) => {
      const kbHeight = event?.endCoordinates?.height || 0
      const kbTop = event?.endCoordinates?.screenY || 0

      if (!rootRef.current?.measureInWindow) {
        setAndroidKeyboardOffset(Math.max(0, kbHeight))
        return
      }

      rootRef.current.measureInWindow((_x, y, _w, h) => {
        const rootBottom = y + h
        const overlap = kbTop > 0 ? Math.ceil(rootBottom - kbTop) : 0
        if (overlap > 0) {
          setAndroidKeyboardOffset(overlap)
        } else if (kbTop <= 0 && kbHeight > 0) {
          setAndroidKeyboardOffset(kbHeight)
        } else if (kbHeight > 0 && h > kbHeight * 1.5) {
          setAndroidKeyboardOffset(0)
        }
        listRef.current?.scrollToEnd({ animated: true })
      })
    }

    const showSub = Keyboard.addListener('keyboardDidShow', (event) => {
      updateOffset(event)
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
      settleTimerRef.current = setTimeout(() => updateOffset(event), 120)
    })

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
      setAndroidKeyboardOffset(0)
    })

    return () => {
      if (settleTimerRef.current) clearTimeout(settleTimerRef.current)
      showSub.remove()
      hideSub.remove()
    }
  }, [])

  const fetchMessages = useCallback(
    async ({ silent = false } = {}) => {
      if (!conversationId) {
        setLoadError('Conversation not specified.')
        setIsLoading(false)
        return
      }

      if (!silent) {
        setIsLoading(true)
        setLoadError(null)
      }

      try {
        const list = await messageService.getMessages(conversationId)
        setMessages(list)
        if (!silent) {
          setLoadError(null)
        }
      } catch (error) {
        if (!silent) {
          setLoadError(getErrorMessage(error, 'Failed to load messages.'))
        }
      } finally {
        if (!silent) {
          setIsLoading(false)
        }
      }
    },
    [conversationId]
  )

  useFocusEffect(
    useCallback(() => {
      fetchMessages({ silent: false })
      const interval = setInterval(() => {
        fetchMessages({ silent: true })
      }, POLL_INTERVAL_MS)

      return () => {
        clearInterval(interval)
      }
    }, [fetchMessages])
  )

  useEffect(() => {
    if (messages.length > 0 && messages.length !== prevCountRef.current) {
      const shouldAnimate = prevCountRef.current > 0
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: shouldAnimate })
      }, 80)
    }
    prevCountRef.current = messages.length
  }, [messages.length])

  const handleSend = async () => {
    const content = draft.trim()
    if (!content || isSendingRef.current || !conversationId) return

    isSendingRef.current = true
    setIsSending(true)
    setSendError(null)

    try {
      const sent = await messageService.sendMessage(conversationId, content)
      const enriched = {
        ...sent,
        username: user?.username || 'you',
        avatar_url: user?.avatar_url || null,
      }
      setMessages((prev) =>
        prev.some((m) => m.id === enriched.id) ? prev : [...prev, enriched]
      )
      setDraft('')
      setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true })
      }, 80)
    } catch (error) {
      setSendError(getErrorMessage(error, 'Failed to send message.'))
    } finally {
      isSendingRef.current = false
      setIsSending(false)
    }
  }

  const renderMessage = ({ item }) => {
    const isMine = Boolean(user && item.sender_id === user.id)
    const timeText = formatBubbleTime(item.created_at)

    return (
      <View
        style={[
          styles.bubbleRow,
          isMine ? styles.bubbleRowMine : styles.bubbleRowTheirs,
        ]}
      >
        <View
          style={[
            styles.bubble,
            isMine ? styles.bubbleMine : styles.bubbleTheirs,
          ]}
        >
          <Text
            style={[
              styles.bubbleText,
              isMine ? styles.bubbleTextMine : styles.bubbleTextTheirs,
            ]}
          >
            {item.content}
          </Text>
          {timeText ? (
            <Text
              style={[
                styles.bubbleTime,
                isMine ? styles.bubbleTimeMine : styles.bubbleTimeTheirs,
              ]}
            >
              {timeText}
            </Text>
          ) : null}
        </View>
      </View>
    )
  }

  const bottomPadding =
    Platform.OS === 'android'
      ? Math.max(insets.bottom, androidKeyboardOffset)
      : 0

  return (
    <View
      ref={rootRef}
      collapsable={false}
      style={[
        styles.root,
        Platform.OS === 'android' ? { paddingBottom: bottomPadding } : null,
      ]}
    >
      <SafeAreaView edges={Platform.OS === 'ios' ? ['bottom'] : []} style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
        {sendError ? (
          <View style={styles.bannerWrap}>
            <ErrorBanner message={sendError} onDismiss={() => setSendError(null)} />
          </View>
        ) : null}

        {isLoading ? (
          <LoadingState message="Loading messages..." />
        ) : loadError ? (
          <View style={styles.centerState}>
            <ErrorBanner message={loadError} />
            <Pressable
              onPress={() => fetchMessages({ silent: false })}
              style={styles.retryBtn}
            >
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesList}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() => {
              if (messages.length > 0 && prevCountRef.current === 0) {
                listRef.current?.scrollToEnd({ animated: false })
              }
            }}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyText}>
                  Say hello to @{otherUsername || 'user'}.
                </Text>
              </View>
            }
          />
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={draft}
            onChangeText={setDraft}
            placeholder="Write a message..."
            placeholderTextColor={colors.textMuted}
            multiline
            editable={!isSending && !loadError}
          />
          <Pressable
            onPress={handleSend}
            disabled={!draft.trim() || isSending || Boolean(loadError)}
            style={[
              styles.sendButton,
              (!draft.trim() || isSending || Boolean(loadError)) && styles.sendButtonDisabled,
            ]}
            accessibilityRole="button"
            accessibilityLabel="Send message"
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={18} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  bannerWrap: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  retryBtn: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
  },
  retryText: {
    color: colors.primary,
    fontWeight: '700',
  },
  messagesList: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  bubbleRow: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  bubbleRowMine: {
    justifyContent: 'flex-end',
  },
  bubbleRowTheirs: {
    justifyContent: 'flex-start',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: {
    fontSize: 15,
    lineHeight: 20,
  },
  bubbleTextMine: {
    color: '#FFFFFF',
  },
  bubbleTextTheirs: {
    color: colors.text,
  },
  bubbleTime: {
    fontSize: 10,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  bubbleTimeMine: {
    color: 'rgba(255, 255, 255, 0.78)',
  },
  bubbleTimeTheirs: {
    color: colors.textMuted,
  },
  emptyWrap: {
    paddingVertical: spacing.xxl,
    alignItems: 'center',
  },
  emptyText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 110,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.background,
    ...typography.body,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
})
