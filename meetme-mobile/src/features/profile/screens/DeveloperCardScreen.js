import React, { useCallback, useEffect, useState } from 'react'
import { ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import AppButton from '../../../components/AppButton'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import ScreenContainer from '../../../components/ScreenContainer'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import messageService from '../../messages/services/messageService'
import profileService, { normalizeSafeUrl } from '../services/profileService'

export default function DeveloperCardScreen({ route, navigation }) {
  const userId = route?.params?.userId
  const { user, isAuthenticated } = useAuth()

  const [developer, setDeveloper] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [linkError, setLinkError] = useState(null)
  const [isStartingChat, setIsStartingChat] = useState(false)

  const loadDeveloper = useCallback(async () => {
    if (!userId) {
      setLoadError('Developer not specified.')
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setLoadError(null)
    setLinkError(null)

    try {
      const data = await profileService.getUserProfile(userId)
      // Explicitly omit email so it is never stored or displayed in this screen.
      const { email: _ignoredEmail, ...safeDeveloper } = data
      setDeveloper(safeDeveloper)
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load developer profile.'))
    } finally {
      setIsLoading(false)
    }
  }, [userId])

  useEffect(() => {
    loadDeveloper()
  }, [loadDeveloper])

  const handleOpenLink = async (rawUrl) => {
    setLinkError(null)
    const safeUrl = normalizeSafeUrl(rawUrl)
    if (!safeUrl) {
      return
    }

    try {
      await Linking.openURL(safeUrl)
    } catch {
      setLinkError('Could not open this link on your device.')
    }
  }

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} keyboardAvoiding={false} edges={['bottom']}>
        <LoadingState message="Loading developer profile..." />
      </ScreenContainer>
    )
  }

  if (loadError || !developer) {
    return (
      <ScreenContainer edges={['bottom']}>
        <View style={styles.card}>
          <ErrorBanner message={loadError || 'Developer profile not found.'} />
          <AppButton title="Retry" onPress={loadDeveloper} variant="secondary" />
        </View>
      </ScreenContainer>
    )
  }

  const handleMessage = async () => {
    setLinkError(null)
    if (!isAuthenticated) {
      navigation.navigate('Login')
      return
    }
    if (!developer?.id || developer.id === user?.id || isStartingChat) {
      return
    }

    setIsStartingChat(true)
    try {
      const conversationId = await messageService.startConversation(developer.id)
      navigation.navigate('Chat', {
        conversationId,
        otherUsername: developer.username,
        otherUserId: developer.id,
      })
    } catch (error) {
      setLinkError(getErrorMessage(error, 'Could not start conversation.'))
    } finally {
      setIsStartingChat(false)
    }
  }

  const profile = developer.profile || {}
  const isOwnCard = Boolean(user && developer.id === user.id)
  const skills = Array.isArray(profile.skills) ? profile.skills.filter(Boolean) : []
  const githubLink = normalizeSafeUrl(profile.github_url)
  const portfolioLink = normalizeSafeUrl(profile.portfolio_url)
  const initialLetter = (developer.full_name || developer.username || 'D')
    .charAt(0)
    .toUpperCase()

  return (
    <ScreenContainer edges={['bottom']}>
      <View style={styles.card}>
        <View style={styles.headerCenter}>
          {developer.avatar_url ? (
            <Image source={{ uri: developer.avatar_url }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitial}>{initialLetter}</Text>
            </View>
          )}

          <Text style={styles.fullName}>
            {developer.full_name || developer.username || 'Developer'}
          </Text>
          <Text style={styles.username}>@{developer.username}</Text>

          {profile.headline ? (
            <Text style={styles.headline}>{profile.headline}</Text>
          ) : null}

          {!isOwnCard ? (
            <Pressable
              onPress={handleMessage}
              disabled={isStartingChat}
              style={[styles.messageBtn, isStartingChat && styles.messageBtnDisabled]}
              accessibilityRole="button"
              accessibilityLabel={`Message ${developer.username || 'developer'}`}
            >
              {isStartingChat ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Ionicons name="chatbubble-ellipses-outline" size={18} color="#FFFFFF" />
              )}
              <Text style={styles.messageBtnText}>Message</Text>
            </Pressable>
          ) : null}
        </View>

        <ErrorBanner message={linkError} onDismiss={() => setLinkError(null)} />

        {developer.bio ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <Text style={styles.sectionBody}>{developer.bio}</Text>
          </View>
        ) : null}

        {skills.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <View style={styles.skillsGrid}>
              {skills.map((skill, idx) => (
                <View key={`${skill}-${idx}`} style={styles.skillChip}>
                  <Text style={styles.skillChipText}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {profile.experience ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Experience</Text>
            <Text style={styles.sectionBody}>{profile.experience}</Text>
          </View>
        ) : null}

        {githubLink || portfolioLink ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Links</Text>
            <View style={styles.linksList}>
              {githubLink ? (
                <Pressable
                  onPress={() => handleOpenLink(profile.github_url)}
                  style={styles.linkRow}
                  accessibilityRole="link"
                  accessibilityLabel="Open GitHub profile"
                >
                  <Ionicons name="logo-github" size={20} color={colors.text} />
                  <Text style={styles.linkText} numberOfLines={1}>
                    {githubLink}
                  </Text>
                  <Ionicons name="open-outline" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}

              {portfolioLink ? (
                <Pressable
                  onPress={() => handleOpenLink(profile.portfolio_url)}
                  style={styles.linkRow}
                  accessibilityRole="link"
                  accessibilityLabel="Open portfolio website"
                >
                  <Ionicons name="globe-outline" size={20} color={colors.primary} />
                  <Text style={styles.linkText} numberOfLines={1}>
                    {portfolioLink}
                  </Text>
                  <Ionicons name="open-outline" size={16} color={colors.textMuted} />
                </Pressable>
              ) : null}
            </View>
          </View>
        ) : null}

        {!developer.bio && skills.length === 0 && !profile.experience && !githubLink && !portfolioLink ? (
          <Text style={styles.emptyCardNote}>
            This developer hasn't added contact details yet.
          </Text>
        ) : null}
      </View>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  headerCenter: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.surfaceMuted,
    marginBottom: spacing.md,
  },
  avatarPlaceholder: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.primarySoft,
    borderWidth: 2,
    borderColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarInitial: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.primary,
  },
  fullName: {
    ...typography.heading,
    fontSize: 22,
    textAlign: 'center',
  },
  username: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  headline: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  messageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: spacing.md,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  messageBtnDisabled: {
    opacity: 0.65,
  },
  messageBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  section: {
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sectionTitle: {
    ...typography.label,
    fontSize: 12,
    textTransform: 'uppercase',
    color: colors.textMuted,
    marginBottom: spacing.sm,
  },
  sectionBody: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
  },
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  skillChip: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.full,
  },
  skillChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  linksList: {
    gap: spacing.sm,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  linkText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: colors.primary,
  },
  emptyCardNote: {
    ...typography.caption,
    textAlign: 'center',
    color: colors.textMuted,
    marginTop: spacing.sm,
  },
})
