import React, { useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import AppButton from '../../../components/AppButton'
import AppInput from '../../../components/AppInput'
import ErrorBanner from '../../../components/ErrorBanner'
import ScreenContainer from '../../../components/ScreenContainer'
import { PROJECT_CATEGORIES } from '../../../constants/api'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import announcementService from '../services/announcementService'

export default function CreateAnnouncementScreen({ navigation }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [objectives, setObjectives] = useState('')
  const [requirements, setRequirements] = useState('')
  const [category, setCategory] = useState('other')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isSubmittingRef = useRef(false)

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    }
    if (submitError) {
      setSubmitError(null)
    }
  }

  const validate = () => {
    const errors = {}
    if (!title.trim()) {
      errors.title = 'Title is required'
    }
    if (!description.trim()) {
      errors.description = 'Description is required'
    }
    if (!category || !PROJECT_CATEGORIES.includes(category)) {
      errors.category = 'Please choose a valid category'
    }
    return errors
  }

  const handleSubmit = async () => {
    if (isSubmittingRef.current) return

    const errors = validate()
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setSubmitError(null)
    isSubmittingRef.current = true
    setIsSubmitting(true)

    try {
      await announcementService.createAnnouncement({
        title: title.trim(),
        description: description.trim(),
        objectives: objectives.trim() || null,
        requirements: requirements.trim() || null,
        category,
      })

      setTitle('')
      setDescription('')
      setObjectives('')
      setRequirements('')
      setCategory('other')

      navigation.navigate('Announcements', { refreshAt: Date.now() })
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Failed to post announcement.'))
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <ScreenContainer edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>New Announcement</Text>
        <Text style={styles.subtitle}>
          Share what kind of startups, products, or builders you are looking for.
        </Text>
      </View>

      <View style={styles.card}>
        <ErrorBanner
          message={submitError}
          onDismiss={() => setSubmitError(null)}
        />

        <AppInput
          label="Title"
          value={title}
          onChangeText={(value) => {
            setTitle(value)
            clearFieldError('title')
          }}
          placeholder="e.g. Seeking Early-Stage Fintech Builders"
          autoCapitalize="sentences"
          error={fieldErrors.title}
          editable={!isSubmitting}
        />

        <AppInput
          label="Description"
          value={description}
          onChangeText={(value) => {
            setDescription(value)
            clearFieldError('description')
          }}
          placeholder="Describe your focus, stage, and what you want to see."
          autoCapitalize="sentences"
          multiline
          numberOfLines={4}
          error={fieldErrors.description}
          editable={!isSubmitting}
        />

        <AppInput
          label="Objectives (optional)"
          value={objectives}
          onChangeText={(value) => {
            setObjectives(value)
            clearFieldError('objectives')
          }}
          placeholder="What outcomes or milestones are you targeting?"
          autoCapitalize="sentences"
          multiline
          numberOfLines={3}
          editable={!isSubmitting}
        />

        <AppInput
          label="Requirements (optional)"
          value={requirements}
          onChangeText={(value) => {
            setRequirements(value)
            clearFieldError('requirements')
          }}
          placeholder="Any specific criteria, traction, or tech stack?"
          autoCapitalize="sentences"
          multiline
          numberOfLines={3}
          editable={!isSubmitting}
        />

        <View style={styles.section}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryGrid}>
            {PROJECT_CATEGORIES.map((item) => {
              const selected = category === item
              return (
                <Pressable
                  key={item}
                  disabled={isSubmitting}
                  onPress={() => {
                    setCategory(item)
                    clearFieldError('category')
                  }}
                  style={[
                    styles.categoryChip,
                    selected && styles.categoryChipSelected,
                    isSubmitting && styles.disabledChip,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selected && styles.categoryChipTextSelected,
                    ]}
                  >
                    {item}
                  </Text>
                </Pressable>
              )
            })}
          </View>
          {fieldErrors.category ? (
            <Text style={styles.errorText}>{fieldErrors.category}</Text>
          ) : null}
        </View>

        <AppButton
          title="Post Announcement"
          onPress={handleSubmit}
          loading={isSubmitting}
          disabled={isSubmitting}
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
  section: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryChipSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  disabledChip: {
    opacity: 0.6,
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    textTransform: 'capitalize',
  },
  categoryChipTextSelected: {
    color: colors.primary,
  },
  errorText: {
    marginTop: spacing.xs,
    fontSize: 12,
    fontWeight: '500',
    color: colors.danger,
  },
})
