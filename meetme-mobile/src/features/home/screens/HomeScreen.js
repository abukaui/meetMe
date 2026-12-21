import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import FeedVideoItem from '../components/FeedVideoItem'
import feedService from '../services/feedService'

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
  const [containerHeight, setContainerHeight] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)

  const isLoadingMoreRef = useRef(false)
  const viewabilityConfigRef = useRef({
    itemVisiblePercentThreshold: 80,
  })
  const onViewableItemsChangedRef = useRef(({ viewableItems }) => {
    if (viewableItems && viewableItems.length > 0 && typeof viewableItems[0].index === 'number') {
      setActiveIndex(viewableItems[0].index)
    }
  })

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
      setActiveIndex(0)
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
  }, [loadFeed, isAuthenticated, refreshAt])

  const handleLayout = useCallback((event) => {
    const nextHeight = Math.round(event.nativeEvent.layout.height)
    if (nextHeight > 0) {
      setContainerHeight((prev) => (prev === nextHeight ? prev : nextHeight))
    }
  }, [])

  const renderItem = useCallback(
    ({ item, index }) => (
      <FeedVideoItem
        item={item}
        height={containerHeight}
        isActive={index === activeIndex}
      />
    ),
    [containerHeight, activeIndex]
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

  return (
    <View style={styles.root} onLayout={handleLayout}>
      {isLoading ? (
        <View style={styles.loaderContainer}>
          <LoadingState message="Loading feed..." />
        </View>
      ) : containerHeight > 0 ? (
        <>
          <FlatList
            data={projects}
            keyExtractor={(item) => item.id}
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
                onRefresh={() => loadFeed({ refreshing: true })}
                tintColor="#FFFFFF"
                colors={[colors.primary]}
              />
            }
          />

          {feedError && projects.length > 0 ? (
            <View style={styles.errorOverlay}>
              <ErrorBanner message={feedError} onDismiss={() => setFeedError(null)} />
            </View>
          ) : null}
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
  },
})
