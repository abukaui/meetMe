import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import interactionService from '../services/interactionService'

export default function CommentsSheet({
  visible,
  project,
  onClose,
  onLoginPress,
  onCommentCountChange,
}) {
  const { user, isAuthenticated } = useAuth()
  const insets = useSafeAreaInsets()
  const projectId = project?.id

  const [comments, setComments] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [androidKeyboardOffset, setAndroidKeyboardOffset] = useState(0)

  const rootRef = useRef(null)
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

  const loadComments = useCallback(async () => {
    if (!projectId) return
    setIsLoading(true)
    setLoadError(null)
    setActionError(null)

    try {
      const data = await interactionService.getComments(projectId)
      setComments(data)
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load comments.'))
    } finally {
      setIsLoading(false)
    }
  }, [projectId])

  useEffect(() => {
    if (visible && projectId) {
      setDraft('')
      loadComments()
    } else if (!visible) {
      setComments([])
      setLoadError(null)
      setActionError(null)
      setDraft('')
      setDeletingId(null)
    }
  }, [visible, projectId, loadComments])

  const handleSend = async () => {
    const content = draft.trim()
    if (!content || isSending || !projectId) return

    setIsSending(true)
    setActionError(null)

    try {
      const created = await interactionService.addComment(projectId, content)
      const enriched = {
        ...created,
        username: user?.username || 'you',
        avatar_url: user?.avatar_url || null,
      }
      setComments((prev) => [...prev, enriched])
      setDraft('')
      onCommentCountChange(projectId, 1)
    } catch (error) {
      setActionError(getErrorMessage(error, 'Failed to post comment.'))
    } finally {
      setIsSending(false)
    }
  }

  const handleDelete = async (commentId) => {
    if (!projectId || deletingId) return

    setDeletingId(commentId)
    setActionError(null)

    try {
      await interactionService.deleteComment(commentId)
      setComments((prev) => prev.filter((item) => item.id !== commentId))
      onCommentCountChange(projectId, -1)
    } catch (error) {
      setActionError(getErrorMessage(error, 'Failed to delete comment.'))
    } finally {
      setDeletingId(null)
    }
  }

  const renderComment = ({ item }) => {
    const canDelete = Boolean(user && item.user_id === user.id)
    const isDeleting = deletingId === item.id

    return (
      <View style={styles.commentRow}>
        <View style={styles.commentBody}>
          <Text style={styles.commentAuthor}>@{item.username || 'user'}</Text>
          <Text style={styles.commentContent}>{item.content}</Text>
        </View>

        {canDelete ? (
          <Pressable
            onPress={() => handleDelete(item.id)}
            disabled={isDeleting}
            hitSlop={8}
            style={styles.deleteButton}
            accessibilityRole="button"
            accessibilityLabel="Delete comment"
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.danger} />
            ) : (
              <Ionicons name="trash-outline" size={18} color={colors.danger} />
            )}
          </Pressable>
        ) : null}
      </View>
    )
  }

  const renderEmpty = () => {
    if (isLoading) return null

    if (loadError) {
      return (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Couldn't load comments</Text>
          <Text style={styles.stateSubtitle}>{loadError}</Text>
          <AppButton
            title="Retry"
            onPress={loadComments}
            variant="secondary"
            style={styles.retryButton}
          />
        </View>
      )
    }

    return (
      <View style={styles.centerState}>
        <Text style={styles.stateTitle}>No comments yet</Text>
        <Text style={styles.stateSubtitle}>Be the first to share feedback.</Text>
      </View>
    )
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View
        ref={rootRef}
        collapsable={false}
        style={[
          styles.backdrop,
          Platform.OS === 'android'
            ? { paddingBottom: Math.max(insets.bottom, androidKeyboardOffset) }
            : null,
        ]}
      >
        <Pressable style={styles.backdropTouch} onPress={onClose} />

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardContainer}
        >
          <SafeAreaView
            edges={Platform.OS === 'ios' ? ['bottom'] : []}
            style={styles.sheet}
          >
            <View style={styles.handle} />

            <View style={styles.header}>
              <Text style={styles.headerTitle}>
                Comments ({comments.length})
              </Text>
              <Pressable
                onPress={onClose}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close comments"
              >
                <Ionicons name="close" size={24} color={colors.text} />
              </Pressable>
            </View>

            {actionError ? (
              <View style={styles.errorWrap}>
                <ErrorBanner
                  message={actionError}
                  onDismiss={() => setActionError(null)}
                />
              </View>
            ) : null}

            {isLoading ? (
              <View style={styles.centerState}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.loadingText}>Loading comments...</Text>
              </View>
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(item) => item.id}
                renderItem={renderComment}
                ListEmptyComponent={renderEmpty}
                contentContainerStyle={styles.listContent}
                keyboardShouldPersistTaps="handled"
              />
            )}

            <View style={styles.footer}>
              {isAuthenticated ? (
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    value={draft}
                    onChangeText={setDraft}
                    placeholder="Add a comment..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    editable={!isSending}
                  />
                  <Pressable
                    onPress={handleSend}
                    disabled={!draft.trim() || isSending}
                    style={[
                      styles.sendButton,
                      (!draft.trim() || isSending) && styles.sendButtonDisabled,
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Send comment"
                  >
                    {isSending ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons name="send" size={18} color="#FFFFFF" />
                    )}
                  </Pressable>
                </View>
              ) : (
                <View style={styles.guestFooter}>
                  <Text style={styles.guestText}>Sign in to comment</Text>
                  <AppButton
                    title="Login"
                    onPress={onLoginPress}
                    style={styles.loginButton}
                  />
                </View>
              )}
            </View>
          </SafeAreaView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  backdropTouch: {
    flex: 1,
  },
  keyboardContainer: {
    width: '100%',
    maxHeight: '78%',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    maxHeight: '100%',
    minHeight: 340,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginTop: spacing.sm,
    marginBottom: spacing.xs,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTitle: {
    ...typography.subheading,
  },
  errorWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexGrow: 1,
  },
  commentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  commentBody: {
    flex: 1,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  commentContent: {
    ...typography.body,
    color: colors.textSecondary,
  },
  deleteButton: {
    padding: spacing.xs,
  },
  centerState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  loadingText: {
    ...typography.caption,
    marginTop: spacing.sm,
  },
  stateTitle: {
    ...typography.subheading,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  stateSubtitle: {
    ...typography.caption,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: spacing.md,
    minHeight: 40,
    paddingHorizontal: spacing.xl,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 42,
    maxHeight: 100,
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
  guestFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  guestText: {
    ...typography.body,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  loginButton: {
    minHeight: 40,
    paddingHorizontal: spacing.xl,
  },
})
