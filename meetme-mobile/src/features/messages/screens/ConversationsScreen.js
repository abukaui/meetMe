import React, { useCallback, useState } from 'react'
import {
  FlatList,
  Image,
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
import messageService from '../services/messageService'

const formatTime = (isoDate) => {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''

  const diffSeconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSeconds < 60) return 'now'
  const diffMinutes = Math.floor(diffSeconds / 60)
  if (diffMinutes < 60) return `${diffMinutes}m`
  const diffHours = Math.floor(diffMinutes / 60)
  if (diffHours < 24) return `${diffHours}h`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays < 7) return `${diffDays}d`

  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export default function ConversationsScreen({ navigation }) {
  const [conversations, setConversations] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const loadConversations = useCallback(async ({ refreshing = false } = {}) => {
    if (refreshing) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setLoadError(null)

    try {
      const list = await messageService.getMyConversations()
      setConversations(list)
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load conversations.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useFocusEffect(
    useCallback(() => {
      loadConversations()
    }, [loadConversations])
  )

  const handleOpenChat = (conversation) => {
    navigation.navigate('Chat', {
      conversationId: conversation.id,
      otherUsername: conversation.other_username,
      otherUserId: conversation.other_user_id,
    })
  }

  const renderItem = ({ item }) => {
    const initial = (item.other_username || 'U').charAt(0).toUpperCase()
    const timeText = formatTime(item.last_message_at || item.updated_at)

    return (
      <Pressable
        onPress={() => handleOpenChat(item)}
        style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
        accessibilityRole="button"
        accessibilityLabel={`Open chat with ${item.other_username || 'user'}`}
      >
        {item.other_avatar_url ? (
          <Image source={{ uri: item.other_avatar_url }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarFallback}>
            <Text style={styles.avatarInitial}>{initial}</Text>
          </View>
        )}

        <View style={styles.rowContent}>
          <View style={styles.rowTop}>
            <Text style={styles.username} numberOfLines={1}>
              @{item.other_username || 'user'}
            </Text>
            {timeText ? <Text style={styles.time}>{timeText}</Text> : null}
          </View>

          <Text style={styles.lastMessage} numberOfLines={1}>
            {item.last_message || 'No messages yet'}
          </Text>
        </View>
      </Pressable>
    )
  }

  const renderEmpty = () => {
    if (isLoading) return null

    if (loadError) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Couldn't load messages</Text>
          <Text style={styles.emptySubtitle}>{loadError}</Text>
          <AppButton
            title="Retry"
            onPress={() => loadConversations()}
            variant="secondary"
            style={styles.retryButton}
          />
        </View>
      )
    }

    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No conversations yet</Text>
        <Text style={styles.emptySubtitle}>
          Tap the Message button on any video demo to start chatting with a developer.
        </Text>
      </View>
    )
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.root}>
      {isLoading ? (
        <LoadingState message="Loading conversations..." />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={
            loadError && conversations.length > 0 ? (
              <View style={styles.bannerWrap}>
                <ErrorBanner message={loadError} onDismiss={() => setLoadError(null)} />
              </View>
            ) : null
          }
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadConversations({ refreshing: true })}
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
  bannerWrap: {
    marginBottom: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  rowPressed: {
    opacity: 0.85,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.surfaceMuted,
  },
  avatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.primary,
  },
  rowContent: {
    flex: 1,
    gap: 2,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  username: {
    ...typography.subheading,
    fontSize: 15,
    flex: 1,
  },
  time: {
    fontSize: 12,
    color: colors.textMuted,
  },
  lastMessage: {
    ...typography.caption,
    color: colors.textSecondary,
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
