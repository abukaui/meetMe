import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Platform,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import ScreenContainer from '../../../components/ScreenContainer'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import feedService from '../services/feedService'

export default function HomeScreen({ navigation }) {
  const { user, isAuthenticated, logout } = useAuth()
export default function HomeScreen({ route }) {
  const { isAuthenticated } = useAuth()
  const refreshAt = route?.params?.refreshAt

  const [projects, setProjects] = useState([])
  const [nextCursor, setNextCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [feedError, setFeedError] = useState(null)
  const isLoadingMoreRef = useRef(false)

  const loadFeed = useCallback(async ({ refreshing = false } = {}) => {
    if (refreshing) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setFeedError(null)

    try {
      const data = await feedService.fetchFeed()
      setProjects(data.projects)
      setNextCursor(data.pagination.nextCursor)
      setHasMore(Boolean(data.pagination.hasMore))
    } catch (error) {
      setFeedError(getErrorMessage(error, 'Failed to load feed.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  const loadMore = useCallback(async () => {
    if (!hasMore || !nextCursor || isLoading || isRefreshing || isLoadingMoreRef.current) {
      return
    }

    isLoadingMoreRef.current = true
    setIsLoadingMore(true)

    try {
      const data = await feedService.fetchFeed(nextCursor)
      setProjects((prev) => {
        const seen = new Set(prev.map((item) => item.id))
        const uniqueNext = data.projects.filter((item) => !seen.has(item.id))
        return [...prev, ...uniqueNext]
      })
      setNextCursor(data.pagination.nextCursor)
      setHasMore(Boolean(data.pagination.hasMore))
    } catch (error) {
      setFeedError(getErrorMessage(error, 'Failed to load more projects.'))
    } finally {
      isLoadingMoreRef.current = false
      setIsLoadingMore(false)
    }
  }, [hasMore, nextCursor, isLoading, isRefreshing])

  useEffect(() => {
    loadFeed()
  }, [loadFeed, isAuthenticated])
  }, [loadFeed, isAuthenticated, refreshAt])

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      logout()
      return
    }

    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ])
  }

  const renderHeader = () => (
    <View style={styles.headerSection}>
      {isAuthenticated ? (
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.profileInfo}>
              <Text style={styles.greeting}>
                Hi, {user?.full_name || user?.username || 'Builder'}
              </Text>
              <Text style={styles.handle}>@{user?.username}</Text>
            </View>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>
                {(user?.role || 'general').toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={styles.emailText}>{user?.email}</Text>

          <AppButton
            title="Sign Out"
            onPress={handleLogout}
            variant="outline"
            style={styles.logoutButton}
          />
        </View>
      ) : (
        <View style={styles.profileCard}>
          <Text style={styles.greeting}>Discover builder demos</Text>
          <Text style={styles.guestSubtitle}>
            Browse published projects freely. Sign in to like, comment, follow builders, or post your own.
          </Text>
          <View style={styles.guestActions}>
            <AppButton
              title="Sign In"
              onPress={() => navigation.navigate('Login')}
              style={styles.guestButton}
            />
            <AppButton
              title="Create Account"
              onPress={() => navigation.navigate('Register')}
              variant="outline"
              style={styles.guestButton}
            />
          </View>
        </View>
      )}

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Published Feed</Text>
        <Text style={styles.sectionCount}>{projects.length} projects</Text>
      </View>

      <ErrorBanner message={feedError} onDismiss={() => setFeedError(null)} />
    </View>
  )

  const renderEmpty = () => {
    if (isLoading) return null

    if (feedError) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Couldn't load the feed</Text>
          <Text style={styles.emptySubtitle}>
            Check that your backend server is running, then try again.
          </Text>
          <AppButton
            title="Retry"
            onPress={() => loadFeed()}
            variant="secondary"
            style={styles.retryButton}
          />
        </View>
      )
    }

    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No published projects yet</Text>
        <Text style={styles.emptySubtitle}>
          Published developer demos will show up here as soon as they go live.
        </Text>
      </View>
    )
  }

  const renderProject = ({ item }) => (
    <View style={styles.projectCard}>
      <View style={styles.projectHeader}>
        <Text style={styles.projectTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.categoryPill}>
          <Text style={styles.categoryText}>{item.category}</Text>
      {item.thumbnail_url ? (
        <Image
          source={{ uri: item.thumbnail_url }}
          style={styles.thumbnail}
          resizeMode="cover"
        />
      ) : null}

      <View style={styles.projectBody}>
        <View style={styles.projectHeader}>
          <Text style={styles.projectTitle} numberOfLines={1}>
            {item.title}
          </Text>
          <View style={styles.categoryPill}>
            <Text style={styles.categoryText}>{item.category}</Text>
          </View>
        </View>
      </View>

      <Text style={styles.projectDescription} numberOfLines={2}>
        {item.description}
      </Text>
        <Text style={styles.projectDescription} numberOfLines={2}>
          {item.description}
        </Text>

      <View style={styles.projectMeta}>
        <Text style={styles.metaText}>@{item.username}</Text>
        <Text style={styles.metaText}>
          {item.like_count} likes · {item.comment_count} comments
        </Text>
        <View style={styles.projectMeta}>
          <Text style={styles.metaText}>@{item.username}</Text>
          <Text style={styles.metaText}>
            {item.like_count} likes · {item.comment_count} comments
          </Text>
        </View>
      </View>
    </View>
  )

  const renderFooter = () => {
    if (!isLoadingMore) return null
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    )
  }

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} keyboardAvoiding={false} edges={['bottom']}>
        <LoadingState message="Loading your workspace..." />
        <LoadingState message="Loading feed..." />
      </ScreenContainer>
    )
  }

  return (
    <ScreenContainer scrollable={false} keyboardAvoiding={false} edges={['bottom']}>
      <FlatList
        data={projects}
        keyExtractor={(item) => item.id}
        renderItem={renderProject}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadFeed({ refreshing: true })}
            tintColor={colors.primary}
          />
        }
      />
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  listContent: {
    paddingVertical: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  headerSection: {
    marginBottom: spacing.sm,
    marginBottom: spacing.xs,
  },
  profileCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xl,
    ...shadows.card,
  },
  profileRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  profileInfo: {
    flex: 1,
  },
  greeting: {
    ...typography.heading,
    marginBottom: 2,
  },
  handle: {
    ...typography.caption,
    color: colors.primary,
  },
  rolePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.4,
  },
  emailText: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  logoutButton: {
    minHeight: 44,
  },
  guestSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  guestActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  guestButton: {
    flex: 1,
    minHeight: 44,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.subheading,
  },
  sectionCount: {
    ...typography.caption,
  },
  projectCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadows.card,
  },
  thumbnail: {
    width: '100%',
    height: 190,
    backgroundColor: colors.surfaceMuted,
  },
  projectBody: {
    padding: spacing.lg,
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  projectTitle: {
    ...typography.subheading,
    flex: 1,
  },
  categoryPill: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  projectDescription: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  projectMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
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
  footerLoader: {
    paddingVertical: spacing.lg,
    alignItems: 'center',
  },
})
