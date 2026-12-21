import React, { useCallback, useEffect, useState } from 'react'
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import announcementService from '../services/announcementService'

export default function AnnouncementsScreen({ route }) {
  const refreshAt = route?.params?.refreshAt

  const [announcements, setAnnouncements] = useState([])
  const [expandedId, setExpandedId] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const loadAnnouncements = useCallback(async ({ refreshing = false } = {}) => {
    if (refreshing) {
      setIsRefreshing(true)
    } else {
      setIsLoading(true)
    }
    setLoadError(null)

    try {
      const list = await announcementService.fetchAnnouncements()
      setAnnouncements(list)
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load announcements.'))
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }, [])

  useEffect(() => {
    loadAnnouncements()
  }, [loadAnnouncements, refreshAt])

  const handleToggleExpand = useCallback((id) => {
    setExpandedId((prev) => (prev === id ? null : id))
  }, [])

  const renderHeader = () => {
    if (!loadError || announcements.length === 0) return null
    return (
      <View style={styles.bannerWrap}>
        <ErrorBanner message={loadError} onDismiss={() => setLoadError(null)} />
      </View>
    )
  }

  const renderItem = ({ item }) => {
    const isExpanded = expandedId === item.id
    const hasDetails = Boolean(item.objectives || item.requirements)

    return (
      <Pressable
        onPress={() => handleToggleExpand(item.id)}
        style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
        accessibilityRole="button"
        accessibilityState={{ expanded: isExpanded }}
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle} numberOfLines={isExpanded ? undefined : 1}>
            {item.title}
          </Text>
          {item.category ? (
            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          ) : null}
        </View>

        <Text
          style={styles.cardDescription}
          numberOfLines={isExpanded ? undefined : 2}
        >
          {item.description}
        </Text>

        {isExpanded ? (
          <View style={styles.detailsSection}>
            {item.objectives ? (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Objectives</Text>
                <Text style={styles.detailText}>{item.objectives}</Text>
              </View>
            ) : null}

            {item.requirements ? (
              <View style={styles.detailBlock}>
                <Text style={styles.detailLabel}>Requirements</Text>
                <Text style={styles.detailText}>{item.requirements}</Text>
              </View>
            ) : null}

            {!hasDetails ? (
              <Text style={styles.noDetailsText}>No additional details provided.</Text>
            ) : null}
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <Text style={styles.investorText}>@{item.username || 'investor'}</Text>
          <View style={styles.expandHint}>
            <Text style={styles.expandHintText}>
              {isExpanded ? 'Show less' : 'Tap for details'}
            </Text>
            <Ionicons
              name={isExpanded ? 'chevron-up' : 'chevron-down'}
              size={14}
              color={colors.textMuted}
            />
          </View>
        </View>
      </Pressable>
    )
  }

  const renderEmpty = () => {
    if (isLoading) return null

    if (loadError) {
      return (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyTitle}>Couldn't load announcements</Text>
          <Text style={styles.emptySubtitle}>{loadError}</Text>
          <AppButton
            title="Retry"
            onPress={() => loadAnnouncements()}
            variant="secondary"
            style={styles.retryButton}
          />
        </View>
      )
    }

    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>No open announcements yet</Text>
        <Text style={styles.emptySubtitle}>
          Investor briefs and calls for builders will appear here.
        </Text>
      </View>
    )
  }

  return (
    <SafeAreaView edges={['bottom']} style={styles.root}>
      {isLoading ? (
        <LoadingState message="Loading announcements..." />
      ) : (
        <FlatList
          data={announcements}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          ListHeaderComponent={renderHeader}
          ListEmptyComponent={renderEmpty}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadAnnouncements({ refreshing: true })}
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  cardPressed: {
    opacity: 0.92,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  cardTitle: {
    ...typography.subheading,
    flex: 1,
  },
  categoryPill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
    textTransform: 'capitalize',
  },
  cardDescription: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  detailsSection: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    gap: spacing.md,
  },
  detailBlock: {
    gap: 4,
  },
  detailLabel: {
    ...typography.label,
    fontSize: 12,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },
  detailText: {
    ...typography.body,
    color: colors.text,
    lineHeight: 20,
  },
  noDetailsText: {
    ...typography.caption,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.md,
  },
  investorText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textMuted,
  },
  expandHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  expandHintText: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '500',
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
