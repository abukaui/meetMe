import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { useNavigation } from '@react-navigation/native'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import AnnouncementBanner from '../../announcements/components/AnnouncementBanner'
import announcementService from '../../announcements/services/announcementService'
import CommentsSheet from '../components/CommentsSheet'
import FeedVideoItem from '../components/FeedVideoItem'
import feedService from '../services/feedService'
import interactionService from '../services/interactionService'

const ANNOUNCEMENT_INTERVAL = 4

const shuffleItems = (list) => {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = result[i]
    result[i] = result[j]
    result[j] = temp
  }
  return result
}

export default function HomeScreen({ route }) {
  const navigation = useNavigation()
  const { user, isAuthenticated } = useAuth()
  const refreshAt = route?.params?.refreshAt

  const [projects, setProjects] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [nextCursor, setNextCursor] = useState(null)
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [feedError, setFeedError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [containerHeight, setContainerHeight] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const [commentProjectId, setCommentProjectId] = useState(null)

  const isLoadingMoreRef = useRef(false)
  const pendingLikesRef = useRef(new Set())
  const viewabilityConfigRef = useRef({
    itemVisiblePercentThreshold: 80,
  })
  const onViewableItemsChangedRef = useRef(({ viewableItems }) => {
    if (viewableItems && viewableItems.length > 0 && typeof viewableItems[0].index === 'number') {
      setActiveIndex(viewableItems[0].index)
    }
  })

  const loadAnnouncements = useCallback(async () => {
    try {
      const list = await announcementService.fetchAnnouncements()
      setAnnouncements(shuffleItems(list))
    } catch {
      // Silently ignore announcement failures so the video feed is never blocked.
      setAnnouncements([])
    }
  }, [])

  const loadFeed = useCallback(async ({ refreshing = false } = {}) => {
    if (refreshing) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setFeedError(null)
    setActionError(null)

    try {
      const data = await feedService.fetchFeed()
      setProjects(data.projects)
      setNextCursor(data.pagination.nextCursor)
      setHasMore(Boolean(data.pagination.hasMore))
      setActiveIndex(0)
    } catch (error) {
      setFeedError(getErrorMessage(error, 'Failed to load feed.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  const handleRefresh = useCallback(() => {
    loadFeed({ refreshing: true })
    loadAnnouncements()
  }, [loadFeed, loadAnnouncements])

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
    loadAnnouncements()
  }, [loadAnnouncements])

  useEffect(() => {
    loadFeed()
  }, [loadFeed, isAuthenticated, refreshAt])

  const displayedItems = useMemo(() => {
    const items = []
    let announcementIdx = 0

    for (let i = 0; i < projects.length; i++) {
      const project = projects[i]
      items.push({
        type: 'video',
        key: project.id,
        data: project,
      })

      if (
        (i + 1) % ANNOUNCEMENT_INTERVAL === 0 &&
        announcementIdx < announcements.length
      ) {
        const announcement = announcements[announcementIdx]
        items.push({
          type: 'announcement',
          key: `ann-${announcement.id}`,
          data: announcement,
        })
        announcementIdx++
      }
    }

    return items
  }, [projects, announcements])

  const handleLayout = useCallback((event) => {
    const nextHeight = Math.round(event.nativeEvent.layout.height)
    if (nextHeight > 0) {
      setContainerHeight((prev) => (prev === nextHeight ? prev : nextHeight))
    }
  }, [])

  const handleToggleLike = useCallback(
    async (project) => {
      if (!isAuthenticated) {
        navigation.navigate('Login')
        return
      }

      if (!project?.id || pendingLikesRef.current.has(project.id)) {
        return
      }

      const wasLiked = Boolean(project.is_liked)
      const previousCount = typeof project.like_count === 'number' ? project.like_count : 0
      const nextLiked = !wasLiked
      const nextCount = Math.max(0, previousCount + (nextLiked ? 1 : -1))

      pendingLikesRef.current.add(project.id)
      setActionError(null)

      // Optimistic update stored in HomeScreen's projects array
      setProjects((prev) =>
        prev.map((item) =>
          item.id === project.id
            ? { ...item, is_liked: nextLiked, like_count: nextCount }
            : item
        )
      )

      try {
        if (nextLiked) {
          await interactionService.likeProject(project.id)
        } else {
          await interactionService.unlikeProject(project.id)
        }
      } catch (error) {
        // Roll back on failure
        setProjects((prev) =>
          prev.map((item) =>
            item.id === project.id
              ? { ...item, is_liked: wasLiked, like_count: previousCount }
              : item
          )
        )
        setActionError(getErrorMessage(error, 'Could not update like.'))
      } finally {
        pendingLikesRef.current.delete(project.id)
      }
    },
    [isAuthenticated, navigation]
  )

  const handleOpenComments = useCallback((project) => {
    if (!project?.id) return
    setActionError(null)
    setCommentProjectId(project.id)
  }, [])

  const handleCloseComments = useCallback(() => {
    setCommentProjectId(null)
  }, [])

  const handleLoginFromComments = useCallback(() => {
    setCommentProjectId(null)
    navigation.navigate('Login')
  }, [navigation])

  const handleCommentCountChange = useCallback((projectId, delta) => {
    setProjects((prev) =>
      prev.map((item) =>
        item.id === projectId
          ? {
              ...item,
              comment_count: Math.max(0, (item.comment_count || 0) + delta),
            }
          : item
      )
    )
  }, [])

  const isCommentsOpen = Boolean(commentProjectId)
  const activeCommentProject = commentProjectId
    ? projects.find((item) => item.id === commentProjectId) || null
    : null

  const renderItem = useCallback(
    ({ item: entry, index }) => {
      if (entry.type === 'announcement') {
        return (
          <AnnouncementBanner
            item={entry.data}
            height={containerHeight}
          />
        )
      }

      const project = entry.data
      return (
        <FeedVideoItem
          item={project}
          height={containerHeight}
          isActive={index === activeIndex && !isCommentsOpen}
          isOwnProject={Boolean(user && project.developer_id === user.id)}
          onToggleLike={handleToggleLike}
          onOpenComments={handleOpenComments}
        />
      )
    },
    [containerHeight, activeIndex, isCommentsOpen, user, handleToggleLike, handleOpenComments]
  )

  const renderEmpty = () => {
    if (isLoading) return null

    if (feedError) {
      return (
        <View style={[styles.emptyContainer, containerHeight ? { height: containerHeight } : null]}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Couldn't load the feed</Text>
            <Text style={styles.emptySubtitle}>{feedError}</Text>
            <AppButton
              title="Retry"
              onPress={() => loadFeed()}
              variant="secondary"
              style={styles.retryButton}
            />
          </View>
        </View>
      )
    }

    return (
      <View style={[styles.emptyContainer, containerHeight ? { height: containerHeight } : null]}>
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>No published projects yet</Text>
          <Text style={styles.emptySubtitle}>
            Published developer demos will show up here as soon as they go live.
          </Text>
        </View>
      </View>
    )
  }

  const renderFooter = () => {
    if (!isLoadingMore) return null
    return (
      <View style={styles.footerLoader}>
        <ActivityIndicator size="small" color="#FFFFFF" />
      </View>
    )
  }

  const bannerMessage = actionError || (projects.length > 0 ? feedError : null)

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <LoadingState message="Loading feed..." />
        </View>
      ) : containerHeight > 0 ? (
        <>
          <FlatList
            data={displayedItems}
            keyExtractor={(entry) => entry.key}
            renderItem={renderItem}
            ListEmptyComponent={renderEmpty}
            ListFooterComponent={renderFooter}
            pagingEnabled
            showsVerticalScrollIndicator={false}
            windowSize={3}
            initialNumToRender={1}
            viewabilityConfig={viewabilityConfigRef.current}
            onViewableItemsChanged={onViewableItemsChangedRef.current}
            onEndReached={loadMore}
            onEndReachedThreshold={0.5}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor="#FFFFFF"
                colors={[colors.primary]}
              />
            }
          />

          {bannerMessage ? (
            <View style={styles.errorOverlay}>
              <ErrorBanner
                message={bannerMessage}
                onDismiss={() => {
                  setActionError(null)
                  setFeedError(null)
                }}
              />
            </View>
          ) : null}

          <CommentsSheet
            visible={isCommentsOpen}
            project={activeCommentProject}
            onClose={handleCloseComments}
            onLoginPress={handleLoginFromComments}
            onCommentCountChange={handleCommentCountChange}
          />
        </>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loaderContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  emptyCard: {
    width: '100%',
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
    backgroundColor: '#000000',
  },
  errorOverlay: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    zIndex: 10,
  },
})
