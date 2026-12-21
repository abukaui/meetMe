import React, { useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import * as ImagePicker from 'expo-image-picker'
import AppButton from '../../../components/AppButton'
import AppInput from '../../../components/AppInput'
import ErrorBanner from '../../../components/ErrorBanner'
import LoadingState from '../../../components/LoadingState'
import ScreenContainer from '../../../components/ScreenContainer'
import { PROJECT_CATEGORIES } from '../../../constants/api'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import { validateCreateProjectForm } from '../../../utils/validation'
import projectService from '../services/projectService'
import uploadService from '../services/uploadService'

export default function CreateProjectScreen({ navigation }) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('other')
  const [videoAsset, setVideoAsset] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const isSubmittingRef = useRef(false)
  const uploadedMediaRef = useRef(null)
  const draftProjectIdRef = useRef(null)

  const clearFieldError = (field) => {
    if (field === 'title' || field === 'description' || field === 'category') {
      draftProjectIdRef.current = null
    }
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    }
    if (submitError) {
      setSubmitError(null)
    }
  }

  const setSelectedVideo = (asset) => {
    uploadedMediaRef.current = null
    draftProjectIdRef.current = null
    setVideoAsset(asset)
    clearFieldError('video')
  }

  const handleRemoveVideo = () => {
    if (isSubmitting) return
    uploadedMediaRef.current = null
    draftProjectIdRef.current = null
    setVideoAsset(null)
  }

  const handlePickVideo = async () => {
    if (isSubmitting) return
    setSubmitError(null)

    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync()
      if (!permission.granted) {
        const message = permission.canAskAgain
          ? 'Media library permission is required to pick a video.'
          : 'Media library permission is denied. Enable it in your device Settings to pick a video.'
        setSubmitError(message)
        return
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        videoMaxDuration: 60,
        quality: 1,
      })

      if (result.canceled || !result.assets?.length) {
        return
      }

      setSelectedVideo(result.assets[0])
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Failed to pick video.'))
    }
  }

  const handleRecordVideo = async () => {
    if (isSubmitting) return
    setSubmitError(null)

    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync()
      if (!permission.granted) {
        const message = permission.canAskAgain
          ? 'Camera permission is required to record a video.'
          : 'Camera permission is denied. Enable it in your device Settings to record a video.'
        setSubmitError(message)
        return
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['videos'],
        videoMaxDuration: 60,
        quality: 1,
      })

      if (result.canceled || !result.assets?.length) {
        return
      }

      setSelectedVideo(result.assets[0])
    } catch (error) {
      const message = getErrorMessage(
        error,
        'Camera is not available on this device. Use Choose File instead.'
      )
      setSubmitError(message)
    }
  }

  const handleSubmit = async () => {
    if (isSubmittingRef.current) return

    const errors = validateCreateProjectForm({
      title,
      description,
      category,
      videoUri: videoAsset?.uri,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    if (videoAsset?.fileSize && videoAsset.fileSize > 100 * 1024 * 1024) {
      setSubmitError('Video is too large (max 100 MB). Please pick a smaller clip.')
      return
    }

    setFieldErrors({})
    setSubmitError(null)
    isSubmittingRef.current = true
    setIsSubmitting(true)

    let currentStep = 'Uploading video'

    try {
      let media = uploadedMediaRef.current
      if (!media || media.videoUri !== videoAsset.uri) {
        currentStep = 'Uploading video'
        const videoUrl = await uploadService.uploadVideo(videoAsset, (msg) => {
          setStatusMessage(msg)
        })
        const thumbnailUrl = videoUrl.replace(/\.[a-z0-9]+(\?.*)?$/i, '.jpg$1')
        media = { videoUri: videoAsset.uri, videoUrl, thumbnailUrl }
        uploadedMediaRef.current = media
      }

      let projectId = draftProjectIdRef.current
      if (!projectId) {
        currentStep = 'Creating project'
        setStatusMessage('Creating project...')
        const project = await projectService.createProject({
          title: title.trim(),
          description: description.trim(),
          videoUrl: media.videoUrl,
          thumbnailUrl: media.thumbnailUrl,
          category,
        })
        projectId = project.id
        draftProjectIdRef.current = projectId
      }

      currentStep = 'Publishing project'
      setStatusMessage('Publishing project...')
      await projectService.publishProject(projectId)

      uploadedMediaRef.current = null
      draftProjectIdRef.current = null
      setTitle('')
      setDescription('')
      setCategory('other')
      setVideoAsset(null)
      setStatusMessage('')

      navigation.navigate('Feed', { refreshAt: Date.now() })
    } catch (error) {
      const stepLabel = error?.step || currentStep
      const detail = getErrorMessage(error, 'Failed to publish project.')
      setSubmitError(`${stepLabel}: ${detail}`)
    } finally {
      isSubmittingRef.current = false
      setIsSubmitting(false)
      setStatusMessage('')
    }
  }

  const formatDuration = (durationMs) => {
    if (!durationMs) return null
    const seconds = Math.round(durationMs / 1000)
    return `${seconds}s`
  }

  const formatFileSize = (bytes) => {
    if (!bytes || typeof bytes !== 'number') return null
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <ScreenContainer edges={['bottom']}>
      <View style={styles.header}>
        <Text style={styles.title}>New Project Demo</Text>
        <Text style={styles.subtitle}>
          Upload a short video (up to 60s) to showcase your build.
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
          placeholder="e.g. AI Invoice Scanner"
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
          placeholder="What problem does it solve and how does it work?"
          autoCapitalize="sentences"
          multiline
          numberOfLines={4}
          error={fieldErrors.description}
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

        <View style={styles.section}>
          <Text style={styles.label}>Demo Video (max 60s)</Text>
          <View style={styles.videoActionsRow}>
            <Pressable
              onPress={handleRecordVideo}
              disabled={isSubmitting}
              style={[styles.videoSourceBtn, isSubmitting && styles.disabledChip]}
              accessibilityRole="button"
              accessibilityLabel="Record video with camera"
            >
              <Ionicons name="videocam-outline" size={20} color={colors.primary} />
              <Text style={styles.videoSourceText}>Record Video</Text>
            </Pressable>

            <Pressable
              onPress={handlePickVideo}
              disabled={isSubmitting}
              style={[styles.videoSourceBtn, isSubmitting && styles.disabledChip]}
              accessibilityRole="button"
              accessibilityLabel="Choose video from files"
            >
              <Ionicons name="folder-open-outline" size={20} color={colors.primary} />
              <Text style={styles.videoSourceText}>Choose File</Text>
            </Pressable>
          </View>

          {videoAsset ? (
            <View style={styles.videoMeta}>
              <View style={styles.videoMetaInfo}>
                <Text style={styles.videoFileName} numberOfLines={1}>
                  {videoAsset.fileName || 'demo.mp4'}
                </Text>
                <Text style={styles.videoDuration}>
                  {[
                    formatDuration(videoAsset.duration)
                      ? `Duration: ${formatDuration(videoAsset.duration)}`
                      : null,
                    formatFileSize(videoAsset.fileSize)
                      ? `Size: ${formatFileSize(videoAsset.fileSize)}`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Video ready to upload'}
                </Text>
              </View>

              <Pressable
                onPress={handleRemoveVideo}
                disabled={isSubmitting}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Remove selected video"
              >
                <Text style={styles.removeVideoText}>Remove</Text>
              </Pressable>
            </View>
          ) : null}
          {fieldErrors.video ? (
            <Text style={styles.errorText}>{fieldErrors.video}</Text>
          ) : null}
        </View>

        {isSubmitting && statusMessage ? (
          <View style={styles.uploadingBox}>
            <LoadingState message={statusMessage} />
          </View>
        ) : null}

        <AppButton
          title="Publish Project"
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
  videoActionsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  videoSourceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
  },
  videoSourceText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
  videoMeta: {
    marginTop: spacing.sm,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.sm,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  videoMetaInfo: {
    flex: 1,
  },
  videoFileName: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.text,
  },
  videoDuration: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  removeVideoText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  uploadingBox: {
    minHeight: 110,
    marginBottom: spacing.md,
  },
  errorText: {
    marginTop: spacing.xs,
    fontSize: 12,
    fontWeight: '500',
    color: colors.danger,
  },
})
