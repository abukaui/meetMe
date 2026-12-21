import React, { useCallback, useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import AppButton from '../../../components/AppButton'
import AppInput from '../../../components/AppInput'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import ScreenContainer from '../../../components/ScreenContainer'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import profileService from '../services/profileService'

const parseSkillsInput = (raw) =>
  (raw || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

export default function EditContactScreen() {
  const { user } = useAuth()
  const isDeveloper = user?.role === 'developer'

  const [headline, setHeadline] = useState('')
  const [skillsText, setSkillsText] = useState('')
  const [experience, setExperience] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [portfolioUrl, setPortfolioUrl] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [saveSuccess, setSaveSuccess] = useState(null)
  const isSavingRef = useRef(false)

  const loadCurrentProfile = useCallback(async () => {
    if (!isDeveloper) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setLoadError(null)
    try {
      const current = await profileService.getMyProfile()
      const profile = current?.profile || {}
      setHeadline(profile.headline || '')
      setSkillsText(Array.isArray(profile.skills) ? profile.skills.join(', ') : '')
      setExperience(profile.experience || '')
      setGithubUrl(profile.github_url || '')
      setPortfolioUrl(profile.portfolio_url || '')
    } catch (error) {
      setLoadError(getErrorMessage(error, 'Failed to load current contact info.'))
    } finally {
      setIsLoading(false)
    }
  }, [isDeveloper])

  useEffect(() => {
    loadCurrentProfile()
  }, [loadCurrentProfile])

  const clearFeedback = () => {
    if (saveError) setSaveError(null)
    if (saveSuccess) setSaveSuccess(null)
  }

  const handleSave = async () => {
    if (isSavingRef.current || !isDeveloper) return

    isSavingRef.current = true
    setIsSaving(true)
    setSaveError(null)
    setSaveSuccess(null)

    try {
      const updated = await profileService.updateMyProfile({
        headline: headline.trim(),
        skills: parseSkillsInput(skillsText),
        experience: experience.trim(),
        githubUrl: githubUrl.trim(),
        portfolioUrl: portfolioUrl.trim(),
      })
      const profile = updated?.profile || {}
      setHeadline(profile.headline || '')
      setSkillsText(Array.isArray(profile.skills) ? profile.skills.join(', ') : '')
      setExperience(profile.experience || '')
      setGithubUrl(profile.github_url || '')
      setPortfolioUrl(profile.portfolio_url || '')
      setSaveSuccess('Contact info saved successfully.')
    } catch (error) {
      setSaveError(getErrorMessage(error, 'Failed to save contact info.'))
    } finally {
      isSavingRef.current = false
      setIsSaving(false)
    }
  }

  if (!isDeveloper) {
    return (
      <ScreenContainer edges={['bottom']}>
        <View style={styles.card}>
          <Text style={styles.title}>Developer feature</Text>
          <Text style={styles.subtitle}>
            Only developer accounts have a public contact card.
          </Text>
        </View>
      </ScreenContainer>
    )
  }

  if (isLoading) {
    return (
      <ScreenContainer scrollable={false} keyboardAvoiding={false} edges={['bottom']}>
        <LoadingState message="Loading contact info..." />
      </ScreenContainer>
    )
  }

  if (loadError) {
    return (
      <ScreenContainer edges={['bottom']}>
        <View style={styles.card}>
          <ErrorBanner message={loadError} />
          <AppButton title="Retry" onPress={loadCurrentProfile} variant="secondary" />
        </View>
      </ScreenContainer>
    )
  }

  return (
    <ScreenContainer edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>Developer Contact Card</Text>
        <Text style={styles.subtitle}>
          Share your skills, experience, and links so investors can learn more about you.
        </Text>
      </View>

      <View style={styles.card}>
        <ErrorBanner message={saveError} onDismiss={() => setSaveError(null)} />

        {saveSuccess ? (
          <View style={styles.successBanner}>
            <Text style={styles.successText}>{saveSuccess}</Text>
          </View>
        ) : null}

        <AppInput
          label="Headline"
          value={headline}
          onChangeText={(value) => {
            setHeadline(value)
            clearFeedback()
          }}
          placeholder="e.g. Full-stack React Native & Node.js Engineer"
          autoCapitalize="sentences"
          editable={!isSaving}
        />

        <AppInput
          label="Skills (comma separated)"
          value={skillsText}
          onChangeText={(value) => {
            setSkillsText(value)
            clearFeedback()
          }}
          placeholder="e.g. React Native, Node.js, PostgreSQL"
          autoCapitalize="none"
          editable={!isSaving}
        />

        <AppInput
          label="Experience"
          value={experience}
          onChangeText={(value) => {
            setExperience(value)
            clearFeedback()
          }}
          placeholder="Briefly describe your background and past projects."
          autoCapitalize="sentences"
          multiline
          numberOfLines={4}
          editable={!isSaving}
        />

        <AppInput
          label="GitHub URL"
          value={githubUrl}
          onChangeText={(value) => {
            setGithubUrl(value)
            clearFeedback()
          }}
          placeholder="github.com/yourusername"
          keyboardType="url"
          autoCapitalize="none"
          editable={!isSaving}
        />

        <AppInput
          label="Portfolio URL"
          value={portfolioUrl}
          onChangeText={(value) => {
            setPortfolioUrl(value)
            clearFeedback()
          }}
          placeholder="yourportfolio.com"
          keyboardType="url"
          autoCapitalize="none"
          editable={!isSaving}
        />

        <AppButton
          title="Save Contact Info"
          onPress={handleSave}
          loading={isSaving}
          disabled={isSaving}
        />
      </View>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  header: {
    marginBottom: spacing.lg,
  },
  title: {
    ...typography.heading,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.caption,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  successBanner: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.lg,
  },
  successText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#065F46',
  },
})
