import React, { useEffect, useState } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { useIsFocused } from '@react-navigation/native'
import { useVideoPlayer, VideoView } from 'expo-video'
import { radius, spacing } from '../../../theme'

export default function FeedVideoItem({
  item,
  height,
  isActive,
  isOwnProject,
  onToggleLike,
  onOpenComments,
}) {
  const isFocused = useIsFocused()
  const [isUserPaused, setIsUserPaused] = useState(false)
  const [hasFirstFrame, setHasFirstFrame] = useState(false)

  const videoSource = item?.video_url || null

  const player = useVideoPlayer(videoSource, (instance) => {
    instance.loop = true
  })

  useEffect(() => {
    setHasFirstFrame(false)
  }, [videoSource])

  useEffect(() => {
    if (!isActive) {
      setIsUserPaused(false)
    }
  }, [isActive])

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

  const handleTogglePlay = () => {
    if (!videoSource || !isActive || !isFocused) {
      return
    }
    setIsUserPaused((prev) => !prev)
  }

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
              <Ionicons name="play" size={38} color="#FFFFFF" style={styles.playIcon} />
            </View>
          </View>
        ) : null}
      </Pressable>

      <View style={styles.reactionPanel}>
        {isOwnProject ? (
          <View
            style={[styles.reactionButton, styles.readOnlyReaction]}
            accessibilityLabel={`${likeCount} likes`}
          >
            <Ionicons name="heart-outline" size={30} color="rgba(255, 255, 255, 0.65)" />
            <Text style={[styles.reactionCount, styles.readOnlyCount]}>{likeCount}</Text>
          </View>
        ) : (
          <Pressable
            onPress={() => onToggleLike(item)}
            hitSlop={8}
            style={styles.reactionButton}
            accessibilityRole="button"
            accessibilityLabel={isLiked ? 'Unlike project' : 'Like project'}
          >
            <Ionicons
              name={isLiked ? 'heart' : 'heart-outline'}
              size={30}
              color={isLiked ? '#FF3B5C' : '#FFFFFF'}
            />
            <Text style={styles.reactionCount}>{likeCount}</Text>
          </Pressable>
        )}

        <Pressable
          onPress={() => onOpenComments(item)}
          hitSlop={8}
          style={styles.reactionButton}
          accessibilityRole="button"
          accessibilityLabel="Open comments"
        >
          <Ionicons name="chatbubble-outline" size={28} color="#FFFFFF" />
          <Text style={styles.reactionCount}>{commentCount}</Text>
        </Pressable>
      </View>

      <View style={styles.scrim} pointerEvents="none">
        <View style={styles.overlayContent}>
          <View style={styles.metaRow}>
            <Text style={styles.username} numberOfLines={1}>
              @{item?.username || 'developer'}
            </Text>
            {item?.category ? (
              <View style={styles.categoryPill}>
                <Text style={styles.categoryText}>{item.category}</Text>
              </View>
            ) : null}
          </View>

          {item?.title ? (
            <Text style={styles.title} numberOfLines={1}>
              {item.title}
            </Text>
          ) : null}

          {item?.description ? (
            <Text style={styles.description} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}
        </View>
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
  },
  playCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  playIcon: {
    marginLeft: 4,
  },
  reactionPanel: {
    position: 'absolute',
    right: spacing.md,
    bottom: 128,
    alignItems: 'center',
    gap: spacing.lg,
    zIndex: 2,
  },
  reactionButton: {
    alignItems: 'center',
    gap: 4,
  },
  readOnlyReaction: {
    opacity: 0.7,
  },
  reactionCount: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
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
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  overlayContent: {
    maxWidth: '80%',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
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
})
