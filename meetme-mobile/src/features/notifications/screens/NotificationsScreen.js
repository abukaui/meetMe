import React, { useCallback, useRef, useState } from 'react'
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useFocusEffect } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import { colors, radius, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import { useNotifications } from '../context/NotificationsContext'
import notificationService from '../services/notificationService'

const formatRelativeTime = (isoDate) => {
  if (!isoDate) return ''
  const timestamp = new Date(isoDate).getTime()
  if (Number.isNaN(timestamp)) return ''

  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSeconds < 60) return 'just now'

  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m ago`

  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h ago`

  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d ago`

  return new Date(timestamp).toLocaleDateString()
}

export default function NotificationsScreen() {
  const { setUnreadCount } = useNotifications()

  const [notifications, setNotifications] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isMarkingAll, setIsMarkingAll] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const pendingIdsRef = useRef(new Set())

  const syncUnreadCount = useCallback(
    (list) => {
      const count = list.reduce((acc, item) => acc + (item.is_read ? 0 : 1), 0)
      setUnreadCount(count)
    },
    [setUnreadCount]
  )

  const loadNotifications = useCallback(
    async ({ refreshing = false } = {}) => {
      if (refreshing) {
        setIsRefreshing(true)
      } else {
        setIsLoading(true)
      }
      setLoadError(null)
      setActionError(null)

      try {
        const list = await notificationService.getNotifications()
        setNotifications(list)
        syncUnreadCount(list)
      } catch (error) {
        setLoadError(getErrorMessage(error, 'Failed to load notifications.'))
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [syncUnreadCount]
  )

  useFocusEffect(
    useCallback(() => {
      loadNotifications()
    }, [loadNotifications])
  )

  const handleMarkAsRead = useCallback(
    async (notification) => {
      if (!notification?.id || notification.is_read || pendingIdsRef.current.has(notification.id)) {
        return
      }

      pendingIdsRef.current.add(notification.id)
      setActionError(null)

      setNotifications((prev) => {
        const next = prev.map((item) =>
          item.id === notification.id ? { ...item, is_read: true } : item
        )
        syncUnreadCount(next)
        return next
      })

      try {
        await notificationService.markAsRead(notification.id)
      } catch (error) {
        setNotifications((prev) => {
          const next = prev.map((item) =>
            item.id === notification.id ? { ...item, is_read: false } : item
          )
          syncUnreadCount(next)
          return next
        })
        setActionError(getErrorMessage(error, 'Failed to mark notification as read.'))
      } finally {
        pendingIdsRef.current.delete(notification.id)
      }
    },
    [syncUnreadCount]
  )

  const handleMarkAllRead = useCallback(async () => {
    const hasUnread = notifications.some((item) => !item.is_read)
    if (!hasUnread || isMarkingAll) return

    setIsMarkingAll(true)
    setActionError(null)
    const previous = notifications

    setNotifications((prev) => prev.map((item) => ({ ...item, is_read: true })))
    setUnreadCount(0)

    try {
      await notificationService.markAllAsRead()
    } catch (error) {
      setNotifications(previous)
      syncUnreadCount(previous)
      setActionError(getErrorMessage(error, 'Failed to mark all notifications as read.'))
    } finally {
      setIsMarkingAll(false)
    }
  }, [notifications, isMarkingAll, setUnreadCount, syncUnreadCount])

  const unreadInList = notifications.filter((item) => !item.is_read).length

  const renderHeader = () => (
    <View style={styles.headerSection}>
      <View style={styles.headerRow}>
        <Text style={styles.headerCount}>
          {unreadInList > 0 ? `${unreadInList} unread` : 'All caught up'}
        </Text>
        <AppButton
          title="Mark all read"
          onPress={handleMarkAllRead}
          variant="secondary"
          disabled={unreadInList === 0 || isMarkingAll}
          loading={isMarkingAll}
          style={styles.markAllButton}
        />
      </View>

      <ErrorBanner message={actionError} onDismiss={() => setActionError(null)} />
    </View>
  )

  const renderItem = ({ item }) => {
    const isUnread = !item.is_read
    return (
      <Pressable
        onPress={() => handleMarkAsRead(item)}
        disabled={!isUnread}
        style={({ pressed }) => [
          styles.row,
          isUnread ? styles.rowUnread : styles.rowRead,
          isUnread && pressed && styles.rowPressed,
        ]}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}. ${item.body}. ${isUnread ? 'Unread, tap to mark as read' : 'Read'}`}
      >
        <View style={styles.dotColumn}>
          {isUnread ? <View style={styles.unreadDot} /> : null}
        </View>

        <View style={styles.rowContent}>
          <View style={styles.rowTopLine}>
            <Text
              style={[styles.rowTitle, isUnread && styles.rowTitleUnread]}
              numberOfLines={1}
            >
              {item.title}
            </Text>
            <Text style={styles.rowTime}>{formatRelativeTime(item.created_at)}</Text>
          </View>
          <Text style={styles.rowBody}>{item.body}</Text>
        </View>
      </Pressable>
    )
  }

  const renderEmpty = () => {
    if (isLoading) return null

    if (loadError) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Couldn't load notifications</Text>
          <Text style={styles.emptySubtitle}>{loadError}</Text>
          <AppButton
            title="Retry"
            onPress={() => loadNotifications()}
            variant="secondary"
            style={styles.retryButton}
          />
        </View>
      )
    }

    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No notifications yet</Text>
        <Text style={styles.emptySubtitle}>
          Likes, comments, follows, and messages will show up here.
        </Text>
      </View>
    )
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.root}>
      {isLoading ? (
        <LoadingState message="Loading notifications..." />
      ) : (
        <FlatList
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadNotifications({ refreshing: true })}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    padding: spacing.lg,
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  headerSection: {
    marginBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
    gap: spacing.md,
  },
  headerCount: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  markAllButton: {
    minHeight: 36,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  rowUnread: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  rowRead: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
  },
  rowPressed: {
    opacity: 0.85,
  },
  dotColumn: {
    width: 14,
    paddingTop: 6,
    alignItems: 'center',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  rowContent: {
    flex: 1,
  },
  rowTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 2,
  },
  rowTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: colors.textSecondary,
  },
  rowTitleUnread: {
    fontWeight: '700',
    color: colors.text,
  },
  rowTime: {
    fontSize: 12,
    color: colors.textMuted,
  },
  rowBody: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  emptyTitle: {
    ...typography.subheading,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.caption,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryButton: {
    marginTop: spacing.lg,
    minHeight: 42,
    paddingHorizontal: spacing.xl,
  },
})
