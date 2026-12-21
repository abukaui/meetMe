import React, { useCallback, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useFocusEffect } from '@react-navigation/native'
import { SafeAreaView } from 'react-native-safe-area-context'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import announcementService from '../../announcements/services/announcementService'
import CommentsSheet from '../../home/components/CommentsSheet'
import FeedVideoItem from '../../home/components/FeedVideoItem'
import projectService from '../../projects/services/projectService'
import profileService from '../services/profileService'

const GRID_COLUMNS = 3
const GRID_GAP = 2

const ROLE_LABELS = {
  developer: 'DEVELOPER',
  investor: 'INVESTOR',
  general: 'EXPLORER',
}

export default function ProfileScreen({ navigation }) {
  const { user, isAuthenticated, logout } = useAuth()
  const { width: screenWidth, height: screenHeight } = useWindowDimensions()

  const [projects, setProjects] = useState([])
  const [announcements, setAnnouncements] = useState([])
  const [devProfile, setDevProfile] = useState(null)
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false)
  const [isLoadingPosts, setIsLoadingPosts] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [previewProjectId, setPreviewProjectId] = useState(null)
  const [commentProjectId, setCommentProjectId] = useState(null)

  const role = user?.role || 'general'
  const isDeveloper = isAuthenticated && role === 'developer'
  const isInvestor = isAuthenticated && role === 'investor'
  const tileWidth = Math.floor((screenWidth - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS)

  const loadPosts = useCallback(
    async ({ refreshing = false } = {}) => {
      if (!isAuthenticated || !user?.id || (!isDeveloper && !isInvestor)) {
        setProjects([])
        setAnnouncements([])
        setLoadError(null)
        return
      }

      if (refreshing) {
        setIsRefreshing(true)
      } else {
        setIsLoadingPosts(true)
      }
      setLoadError(null)

      try {
        if (isDeveloper) {
          const [list, myProfile] = await Promise.all([
            projectService.fetchDeveloperProjects(user.id),
            profileService.getMyProfile().catch(() => null),
          ])
          setProjects(list)
          if (myProfile) {
            setDevProfile(myProfile.profile || {})
            setHasLoadedProfile(true)
          }
        } else if (isInvestor) {
          const list = await announcementService.fetchInvestorAnnouncements(user.id)
          setAnnouncements(list)
        }
      } catch (error) {
        setLoadError(getErrorMessage(error, 'Failed to load your posts.'))
      } finally {
        setIsLoadingPosts(false)
        setIsRefreshing(false)
      }
    },
    [isAuthenticated, user?.id, isDeveloper, isInvestor]
  )

  useFocusEffect(
    useCallback(() => {
      loadPosts()
    }, [loadPosts])
  )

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

  const handleCommentCountChange = useCallback((projectId, delta) => {
    setProjects((prev) =>
      prev.map((item) =>
        item.id === projectId
          ? { ...item, comment_count: Math.max(0, (item.comment_count || 0) + delta) }
          : item
      )
    )
  }, [])

  const stats = useMemo(() => {
    if (isDeveloper) {
      const totalLikes = projects.reduce((sum, p) => sum + (p.like_count || 0), 0)
      const totalComments = projects.reduce((sum, p) => sum + (p.comment_count || 0), 0)
      return [
        { label: 'Videos', value: projects.length },
        { label: 'Likes', value: totalLikes },
        { label: 'Comments', value: totalComments },
      ]
    }
    if (isInvestor) {
      const openCount = announcements.filter((a) => a.status === 'open').length
      return [
        { label: 'Posts', value: announcements.length },
        { label: 'Open', value: openCount },
      ]
    }
    return []
  }, [isDeveloper, isInvestor, projects, announcements])

  const previewProject = useMemo(() => {
    if (!previewProjectId) return null
    const found = projects.find((p) => p.id === previewProjectId)
    if (!found) return null
    return {
      ...found,
      username: found.username || user?.username,
      full_name: found.full_name || user?.full_name,
      avatar_url: found.avatar_url || user?.avatar_url,
    }
  }, [previewProjectId, projects, user])

  const activeCommentProject = commentProjectId
    ? projects.find((item) => item.id === commentProjectId) || null
    : null

  const initialLetter = (user?.full_name || user?.username || 'M').charAt(0).toUpperCase()

  const renderProfileHeader = () => (
    <View style={styles.headerWrapper}>
      <View style={styles.profileTop}>
        {user?.avatar_url ? (
          <Image source={{ uri: user.avatar_url }} style={styles.avatar} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <Text style={styles.avatarInitial}>{initialLetter}</Text>
          </View>
        )}

        <Text style={styles.displayName}>
          {user?.full_name || user?.username || 'Builder'}
        </Text>
        <Text style={styles.handle}>@{user?.username}</Text>

        <View style={styles.rolePill}>
          <Text style={styles.rolePillText}>
            {ROLE_LABELS[role] || role.toUpperCase()}
          </Text>
        </View>

        {stats.length > 0 ? (
          <View style={styles.statsRow}>
            {stats.map((stat) => (
              <View key={stat.label} style={styles.statItem}>
                <Text style={styles.statValue}>{stat.value}</Text>
                <Text style={styles.statLabel}>{stat.label}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

        <View style={styles.actionsRow}>
          {isDeveloper || isInvestor ? (
            <Pressable
              onPress={() => navigation.navigate('Create')}
              style={styles.primaryActionBtn}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.primaryActionText}>
                {isDeveloper ? 'Upload Video' : 'New Post'}
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            onPress={() => navigation.navigate('Conversations')}
            style={styles.secondaryActionBtn}
            accessibilityRole="button"
            accessibilityLabel="Open messages"
          >
            <View style={styles.iconBtnContent}>
              <Ionicons name="chatbubbles-outline" size={16} color={colors.text} />
              <Text style={styles.secondaryActionText}>Messages</Text>
            </View>
          </Pressable>

          <Pressable onPress={handleLogout} style={styles.secondaryActionBtn}>
            <Text style={styles.secondaryActionText}>Sign Out</Text>
          </Pressable>
        </View>

        {isDeveloper ? (
          <View style={styles.contactSection}>
            <Pressable
              onPress={() => navigation.navigate('EditContact')}
              style={styles.editContactBtn}
              accessibilityRole="button"
              accessibilityLabel="Edit contact info"
            >
              <Ionicons name="create-outline" size={16} color={colors.primary} />
              <Text style={styles.editContactText}>Edit contact info</Text>
            </Pressable>

            {hasLoadedProfile &&
            !devProfile?.headline?.trim() &&
            !devProfile?.github_url?.trim() &&
            !devProfile?.portfolio_url?.trim() ? (
              <Text style={styles.completeCardPrompt}>
                Complete your contact card with a headline, GitHub, or portfolio link so investors can reach you.
              </Text>
            ) : null}
          </View>
        ) : null}

        {user?.email ? <Text style={styles.email}>{user.email}</Text> : null}
      </View>

      {isDeveloper || isInvestor ? (
        <View style={styles.sectionTabBar}>
          <View style={styles.sectionTabActive}>
            <Ionicons
              name={isDeveloper ? 'grid-outline' : 'megaphone-outline'}
              size={20}
              color={colors.text}
            />
            <Text style={styles.sectionTabLabel}>
              {isDeveloper ? 'Videos' : 'Announcements'}
            </Text>
          </View>
        </View>
      ) : null}

      {loadError ? (
        <View style={styles.errorWrap}>
          <ErrorBanner message={loadError} onDismiss={() => setLoadError(null)} />
        </View>
      ) : null}
    </View>
  )

  const renderVideoTile = ({ item, index }) => {
    const isLastInRow = (index + 1) % GRID_COLUMNS === 0
    const statusLabel = item.status && item.status !== 'published' ? item.status.toUpperCase() : null

    return (
      <Pressable
        onPress={() => setPreviewProjectId(item.id)}
        style={[
          styles.gridTile,
          {
            width: tileWidth,
            height: Math.round(tileWidth * 1.32),
            marginRight: isLastInRow ? 0 : GRID_GAP,
            marginBottom: GRID_GAP,
          },
        ]}
      >
        {item.thumbnail_url ? (
          <Image
            source={{ uri: item.thumbnail_url }}
            style={StyleSheet.absoluteFill}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.tileFallback}>
            <Ionicons name="videocam-outline" size={26} color="rgba(255,255,255,0.65)" />
          </View>
        )}

        {statusLabel ? (
          <View style={styles.statusBadge}>
            <Text style={styles.statusBadgeText}>{statusLabel}</Text>
          </View>
        ) : null}

        <View style={styles.tileFooter}>
          <View style={styles.tileStat}>
            <Ionicons name="heart-outline" size={12} color="#FFFFFF" />
            <Text style={styles.tileStatText}>{item.like_count || 0}</Text>
          </View>
          <View style={styles.tileStat}>
            <Ionicons name="chatbubble-outline" size={11} color="#FFFFFF" />
            <Text style={styles.tileStatText}>{item.comment_count || 0}</Text>
          </View>
        </View>
      </Pressable>
    )
  }

  const renderAnnouncementCard = ({ item }) => (
    <View style={styles.announcementCard}>
      <View style={styles.announcementHeader}>
        <Text style={styles.announcementTitle} numberOfLines={1}>
          {item.title}
        </Text>
        <View style={styles.statusPillSmall}>
          <Text style={styles.statusPillSmallText}>
            {(item.status || 'open').toUpperCase()}
          </Text>
        </View>
      </View>
      <Text style={styles.announcementDesc} numberOfLines={2}>
        {item.description}
      </Text>
      <Text style={styles.announcementCategory}>{item.category}</Text>
    </View>
  )

  const renderEmptyPosts = () => {
    if (isLoadingPosts) {
      return (
        <View style={styles.emptyPosts}>
          <ActivityIndicator size="small" color={colors.primary} />
        </View>
      )
    }

    if (!isDeveloper && !isInvestor) {
      return (
        <View style={styles.emptyPosts}>
          <Ionicons name="compass-outline" size={32} color={colors.textMuted} />
          <Text style={styles.emptyTitle}>Explorer account</Text>
          <Text style={styles.emptySubtitle}>
            Browse the Feed and Announcements to discover builders and investors.
          </Text>
        </View>
      )
    }

    return (
      <View style={styles.emptyPosts}>
        <Ionicons
          name={isDeveloper ? 'videocam-outline' : 'megaphone-outline'}
          size={36}
          color={colors.textMuted}
        />
        <Text style={styles.emptyTitle}>
          {isDeveloper ? 'No videos posted yet' : 'No announcements yet'}
        </Text>
        <Text style={styles.emptySubtitle}>
          {isDeveloper
            ? 'Your uploaded demo videos will appear in your grid here.'
            : 'Announcements you publish will appear here.'}
        </Text>
      </View>
    )
  }

  if (!isAuthenticated) {
    return (
      <SafeAreaView edges={['bottom']} style={styles.guestRoot}>
        <View style={styles.guestCard}>
          <View style={styles.guestIconCircle}>
            <Ionicons name="person-outline" size={34} color={colors.primary} />
          </View>
          <Text style={styles.guestTitle}>Join meetMe</Text>
          <Text style={styles.guestSubtitle}>
            Sign in or create an account to publish demos, follow builders, and save projects.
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
      </SafeAreaView>
    )
  }

  const listData = isDeveloper ? projects : isInvestor ? announcements : []

  return (
    <SafeAreaView edges={['bottom']} style={styles.root}>
      <FlatList
        key={isDeveloper ? 'dev-grid' : 'list-view'}
        data={listData}
        numColumns={isDeveloper ? GRID_COLUMNS : 1}
        keyExtractor={(item) => item.id}
        renderItem={isDeveloper ? renderVideoTile : renderAnnouncementCard}
        ListHeaderComponent={renderProfileHeader}
        ListEmptyComponent={renderEmptyPosts}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadPosts({ refreshing: true })}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      <Modal
        visible={Boolean(previewProject)}
        animationType="slide"
        onRequestClose={() => setPreviewProjectId(null)}
      >
        <View style={styles.previewModal}>
          {previewProject ? (
            <FeedVideoItem
              item={previewProject}
              height={screenHeight}
              isActive={!commentProjectId}
              isOwnProject
              onToggleLike={() => {}}
              onOpenComments={(proj) => setCommentProjectId(proj.id)}
            />
          ) : null}

          <Pressable
            onPress={() => setPreviewProjectId(null)}
            hitSlop={10}
            style={styles.closePreviewBtn}
            accessibilityRole="button"
            accessibilityLabel="Close video preview"
          >
            <Ionicons name="close" size={26} color="#FFFFFF" />
          </Pressable>

          <CommentsSheet
            visible={Boolean(commentProjectId)}
            project={activeCommentProject}
            onClose={() => setCommentProjectId(null)}
            onLoginPress={() => setCommentProjectId(null)}
            onCommentCountChange={handleCommentCountChange}
          />
        </View>
      </Modal>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  listContent: {
    paddingBottom: spacing.xxl,
    flexGrow: 1,
  },
  headerWrapper: {
    backgroundColor: colors.surface,
  },
  profileTop: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    marginBottom: spacing.md,
    backgroundColor: colors.surfaceMuted,
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  avatarInitial: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.primary,
  },
  displayName: {
    ...typography.heading,
    fontSize: 20,
    textAlign: 'center',
  },
  handle: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  rolePill: {
    marginTop: spacing.sm,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xxl,
    marginTop: spacing.lg,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  bio: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.sm,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryActionBtn: {
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: spacing.lg,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryActionText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '600',
  },
  iconBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  contactSection: {
    marginTop: spacing.sm,
    alignItems: 'center',
    width: '100%',
    gap: spacing.xs,
  },
  editContactBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  editContactText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '700',
  },
  completeCardPrompt: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 17,
    paddingHorizontal: spacing.sm,
  },
  email: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
  sectionTabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    justifyContent: 'center',
  },
  sectionTabActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xl,
    borderBottomWidth: 2,
    borderBottomColor: colors.text,
  },
  sectionTabLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  errorWrap: {
    padding: spacing.md,
  },
  gridTile: {
    backgroundColor: '#111111',
    overflow: 'hidden',
    position: 'relative',
  },
  tileFallback: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1F2937',
  },
  statusBadge: {
    position: 'absolute',
    top: 6,
    left: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  tileFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 6,
    paddingVertical: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  tileStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  tileStatText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  announcementCard: {
    backgroundColor: colors.background,
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  announcementHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: 4,
  },
  announcementTitle: {
    ...typography.subheading,
    flex: 1,
    fontSize: 15,
  },
  statusPillSmall: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  statusPillSmallText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.primary,
  },
  announcementDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 19,
  },
  announcementCategory: {
    marginTop: 6,
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'capitalize',
  },
  emptyPosts: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    gap: spacing.xs,
  },
  emptyTitle: {
    ...typography.subheading,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  emptySubtitle: {
    ...typography.caption,
    textAlign: 'center',
    lineHeight: 20,
  },
  guestRoot: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  guestCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    ...shadows.card,
  },
  guestIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  guestTitle: {
    ...typography.heading,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  guestSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  guestActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    width: '100%',
  },
  guestButton: {
    flex: 1,
    minHeight: 46,
  },
  previewModal: {
    flex: 1,
    backgroundColor: '#000000',
  },
  closePreviewBtn: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 52 : 20,
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 20,
  },
})
