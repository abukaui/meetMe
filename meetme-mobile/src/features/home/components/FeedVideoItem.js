import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ActivityIndicator,
  Alert,
  Image,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { useVideoPlayer, VideoView } from 'expo-video'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, spacing } from '../../../theme'
import { getErrorMessage } from '../../../utils/error'
import messageService from '../../messages/services/messageService'

const SEEK_STEP_SECONDS = 5

const formatTime = (seconds) => {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return '0:00'
  }
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export default function FeedVideoItem({
  item,
  height,
  isActive,
  isOwnProject,
  onToggleLike,
  onOpenComments,
}) {
  const isFocused = useIsFocused()
  const navigation = useNavigation()
  const { isAuthenticated } = useAuth()
  const [isUserPaused, setIsUserPaused] = useState(false)
  const [isStartingChat, setIsStartingChat] = useState(false)
  const [hasFirstFrame, setHasFirstFrame] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isScrubbing, setIsScrubbing] = useState(false)
  const [scrubTime, setScrubTime] = useState(0)

  const barWidthRef = useRef(0)
  const durationRef = useRef(0)
  const isScrubbingRef = useRef(false)

  const videoSource = item?.video_url || null

  const player = useVideoPlayer(videoSource, (instance) => {
    instance.loop = true
    instance.timeUpdateEventInterval = 0.25
  })

  useEffect(() => {
    durationRef.current = duration
  }, [duration])

  useEffect(() => {
    setHasFirstFrame(false)
    setCurrentTime(0)
    setDuration(0)
    setIsScrubbing(false)
    isScrubbingRef.current = false
  }, [videoSource])

  useEffect(() => {
    if (!isActive) {
      setIsUserPaused(false)
    }
  }, [isActive])

  useEffect(() => {
    if (!player || !videoSource) {
      return undefined
    }

    const syncDuration = (maybeDuration) => {
      const next =
        typeof maybeDuration === 'number' && maybeDuration > 0
          ? maybeDuration
          : player.duration
      if (typeof next === 'number' && Number.isFinite(next) && next > 0) {
        setDuration(next)
      }
    }

    const timeSub = player.addListener('timeUpdate', (payload) => {
      if (!isScrubbingRef.current && typeof payload?.currentTime === 'number') {
        setCurrentTime(payload.currentTime)
      }
      if (durationRef.current <= 0) {
        syncDuration()
      }
    })

    const loadSub = player.addListener('sourceLoad', (payload) => {
      syncDuration(payload?.duration)
    })

    const statusSub = player.addListener('statusChange', () => {
      syncDuration()
    })

    try {
      syncDuration()
    } catch {
      // Player may still be initializing.
    }

    return () => {
      timeSub?.remove?.()
      loadSub?.remove?.()
      statusSub?.remove?.()
    }
  }, [player, videoSource])

  useEffect(() => {
    if (!player || !videoSource) {
      return
    }

    const shouldPlay = isActive && isFocused && !isUserPaused
    try {
      if (shouldPlay) {
        player.play()
      } else {
        player.pause()
      }
    } catch {
      // Player may already be released during fast scrolling/unmount.
    }
  }, [player, videoSource, isActive, isFocused, isUserPaused])

  const seekTo = useCallback(
    (targetSeconds) => {
      if (!player || !videoSource) return
      const maxDuration = durationRef.current > 0 ? durationRef.current : Number.POSITIVE_INFINITY
      const clamped = Math.max(0, Math.min(targetSeconds, maxDuration))
      try {
        player.currentTime = clamped
        setCurrentTime(clamped)
      } catch {
        // Ignore seek errors if player is not ready or already released.
      }
    },
    [player, videoSource]
  )

  const handleSkip = useCallback(
    (delta) => {
      const base = isScrubbingRef.current ? scrubTime : currentTime
      seekTo(base + delta)
    },
    [currentTime, scrubTime, seekTo]
  )

  const getTimeFromLocationX = (locationX) => {
    const width = barWidthRef.current
    const dur = durationRef.current
    if (width <= 0 || dur <= 0) return 0
    const ratio = Math.max(0, Math.min(1, locationX / width))
    return ratio * dur
  }

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => durationRef.current > 0,
        onStartShouldSetPanResponderCapture: () => durationRef.current > 0,
        onMoveShouldSetPanResponder: () => durationRef.current > 0,
        onMoveShouldSetPanResponderCapture: () => durationRef.current > 0,
        onPanResponderGrant: (event) => {
          const nextTime = getTimeFromLocationX(event.nativeEvent.locationX)
          isScrubbingRef.current = true
          setIsScrubbing(true)
          setScrubTime(nextTime)
        },
        onPanResponderMove: (event) => {
          const nextTime = getTimeFromLocationX(event.nativeEvent.locationX)
          setScrubTime(nextTime)
        },
        onPanResponderRelease: (event) => {
          const nextTime = getTimeFromLocationX(event.nativeEvent.locationX)
          isScrubbingRef.current = false
          setIsScrubbing(false)
          seekTo(nextTime)
        },
        onPanResponderTerminate: () => {
          isScrubbingRef.current = false
          setIsScrubbing(false)
        },
      }),
    [seekTo]
  )

  const handleTogglePlay = () => {
    if (!videoSource || !isActive || !isFocused) {
      return
    }
    setIsUserPaused((prev) => !prev)
  }

  const handleOpenDeveloperCard = () => {
    if (!item?.developer_id) return
    navigation.navigate('DeveloperCard', { userId: item.developer_id })
  }

  const handleMessageDeveloper = async () => {
    if (!isAuthenticated) {
      navigation.navigate('Login')
      return
    }
    if (!item?.developer_id || isOwnProject || isStartingChat) return

    setIsStartingChat(true)
    try {
      const conversationId = await messageService.startConversation(item.developer_id)
      navigation.navigate('Chat', {
        conversationId,
        otherUsername: item.username,
        otherUserId: item.developer_id,
      })
    } catch (error) {
      Alert.alert('Message', getErrorMessage(error, 'Could not start conversation.'))
    } finally {
      setIsStartingChat(false)
    }
  }

  const authorInitial = (item?.full_name || item?.username || 'D').charAt(0).toUpperCase()
  const displayedTime = isScrubbing ? scrubTime : currentTime
  const progressRatio = duration > 0 ? Math.max(0, Math.min(1, displayedTime / duration)) : 0
  const progressPercent = `${progressRatio * 100}%`

  const isLiked = Boolean(item?.is_liked)
  const likeCount = typeof item?.like_count === 'number' ? item.like_count : 0
  const commentCount = typeof item?.comment_count === 'number' ? item.comment_count : 0

  return (
    <View style={[styles.container, { height }]}>
      <Pressable style={styles.mediaArea} onPress={handleTogglePlay}>
        {videoSource ? (
          <VideoView
            player={player}
            style={StyleSheet.absoluteFill}
            contentFit="contain"
            nativeControls={false}
            surfaceType="textureView"
            onFirstFrameRender={() => setHasFirstFrame(true)}
          />
        ) : null}

        {item?.thumbnail_url && (!hasFirstFrame || !videoSource) ? (
          <Image
            source={{ uri: item.thumbnail_url }}
            style={StyleSheet.absoluteFill}
            resizeMode="contain"
            pointerEvents="none"
          />
        ) : null}

        {isActive && isUserPaused ? (
          <View style={styles.playOverlay} pointerEvents="none">
            <View style={styles.playCircle}>
              <Ionicons name="play" size={40} color="#FFFFFF" style={styles.playIcon} />
            </View>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.reactionPanel} pointerEvents="box-none">
        {isOwnProject ? (
          <View
            style={[styles.reactionButton, styles.readOnlyReaction]}
            accessibilityLabel={`${likeCount} likes`}
          >
            <Ionicons name="heart-outline" size={32} color="rgba(255, 255, 255, 0.7)" />
            <Text style={[styles.reactionCount, styles.readOnlyCount]}>{likeCount}</Text>
          </View>
        ) : (
          <Pressable
            onPress={() => onToggleLike(item)}
            hitSlop={10}
            style={styles.reactionButton}
            accessibilityRole="button"
            accessibilityLabel={isLiked ? 'Unlike project' : 'Like project'}
          >
            <Ionicons
              name={isLiked ? 'heart' : 'heart-outline'}
              size={32}
              color={isLiked ? '#FF3B5C' : '#FFFFFF'}
            />
            <Text style={styles.reactionCount}>{likeCount}</Text>
          </Pressable>
        )}

        <Pressable
          onPress={() => onOpenComments(item)}
          hitSlop={10}
          style={styles.reactionButton}
          accessibilityRole="button"
          accessibilityLabel="Open comments"
        >
          <Ionicons name="chatbubble-outline" size={30} color="#FFFFFF" />
          <Text style={styles.reactionCount}>{commentCount}</Text>
        </Pressable>

        {!isOwnProject ? (
          <Pressable
            onPress={handleMessageDeveloper}
            disabled={isStartingChat}
            hitSlop={10}
            style={styles.reactionButton}
            accessibilityRole="button"
            accessibilityLabel={`Message ${item?.username || 'developer'}`}
          >
            {isStartingChat ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="chatbubble-ellipses-outline" size={28} color="#FFFFFF" />
            )}
            <Text style={styles.reactionCount}>Msg</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.scrim} pointerEvents="box-none">
        <View style={styles.overlayContent} pointerEvents="box-none">
          <View style={styles.metaRow} pointerEvents="box-none">
            <Pressable
              onPress={handleOpenDeveloperCard}
              hitSlop={6}
              style={styles.authorButton}
              accessibilityRole="button"
              accessibilityLabel={`View ${item?.username || 'developer'} profile`}
            >
              {item?.avatar_url ? (
                <Image source={{ uri: item.avatar_url }} style={styles.authorAvatar} />
              ) : (
                <View style={styles.authorAvatarFallback}>
                  <Text style={styles.authorAvatarInitial}>{authorInitial}</Text>
                </View>
              )}
              <Text style={styles.username} numberOfLines={1}>
                @{item?.username || 'developer'}
              </Text>
            </Pressable>
            {item?.category ? (
              <View style={styles.categoryPill} pointerEvents="none">
                <Text style={styles.categoryText}>{item.category}</Text>
              </View>
            ) : null}
          </View>

          {item?.title ? (
            <Text style={styles.title} numberOfLines={1} pointerEvents="none">
              {item.title}
            </Text>
          ) : null}

          {item?.description ? (
            <Text style={styles.description} numberOfLines={2} pointerEvents="none">
              {item.description}
            </Text>
          ) : null}
        </View>

        {videoSource ? (
          <View style={styles.seekSection}>
            <View
              style={styles.scrubTouchArea}
              onLayout={(event) => {
                barWidthRef.current = event.nativeEvent.layout.width
              }}
              {...panResponder.panHandlers}
            >
              <View style={styles.scrubTrack} pointerEvents="none">
                <View style={[styles.scrubFill, { width: progressPercent }]} />
                <View style={[styles.scrubThumb, { left: progressPercent }]} />
              </View>
            </View>

            <View style={styles.controlsRow}>
              <Text style={styles.timeText}>{formatTime(displayedTime)}</Text>

              <View style={styles.skipButtons}>
                <Pressable
                  onPress={() => handleSkip(-SEEK_STEP_SECONDS)}
                  hitSlop={8}
                  style={styles.skipButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Rewind ${SEEK_STEP_SECONDS} seconds`}
                >
                  <Ionicons name="play-back" size={16} color="#FFFFFF" />
                  <Text style={styles.skipLabel}>-{SEEK_STEP_SECONDS}s</Text>
                </Pressable>

                <Pressable
                  onPress={() => handleSkip(SEEK_STEP_SECONDS)}
                  hitSlop={8}
                  style={styles.skipButton}
                  accessibilityRole="button"
                  accessibilityLabel={`Forward ${SEEK_STEP_SECONDS} seconds`}
                >
                  <Text style={styles.skipLabel}>+{SEEK_STEP_SECONDS}s</Text>
                  <Ionicons name="play-forward" size={16} color="#FFFFFF" />
                </Pressable>
              </View>

              <Text style={styles.timeText}>{formatTime(duration)}</Text>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000000',
    overflow: 'hidden',
  },
  mediaArea: {
    flex: 1,
    backgroundColor: '#000000',
  },
  playOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 4,
  },
  playCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.35)',
  },
  playIcon: {
    marginLeft: 4,
  },
  reactionPanel: {
    position: 'absolute',
    right: spacing.md,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.xl,
    zIndex: 5,
  },
  reactionButton: {
    alignItems: 'center',
    gap: 4,
  },
  readOnlyReaction: {
    opacity: 0.75,
  },
  reactionCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  readOnlyCount: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  scrim: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    zIndex: 3,
  },
  overlayContent: {
    maxWidth: '82%',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  authorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  authorAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  authorAvatarFallback: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  authorAvatarInitial: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  username: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  categoryPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  description: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 13,
    lineHeight: 18,
  },
  seekSection: {
    marginTop: spacing.sm,
  },
  scrubTouchArea: {
    height: 26,
    justifyContent: 'center',
  },
  scrubTrack: {
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    justifyContent: 'center',
  },
  scrubFill: {
    height: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  scrubThumb: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: -6,
    backgroundColor: '#FFFFFF',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  timeText: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    minWidth: 38,
  },
  skipButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  skipLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
})
