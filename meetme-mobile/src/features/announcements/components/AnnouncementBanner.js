import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { radius, spacing } from '../../../theme'

const CATEGORY_BACKGROUNDS = {
  fintech: '#0F2942',
  edtech: '#1D2A4A',
  healthtech: '#0D332E',
  ecommerce: '#3B2118',
  social: '#2E1A47',
  productivity: '#1E293B',
  ai: '#111827',
  other: '#1C1917',
}

const formatPostedDate = (isoDate) => {
  if (!isoDate) return ''
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function AnnouncementBanner({ item, height }) {
  const categoryKey = (item?.category || 'other').toLowerCase()
  const backgroundColor = CATEGORY_BACKGROUNDS[categoryKey] || CATEGORY_BACKGROUNDS.other
  const postedDate = formatPostedDate(item?.created_at)

  return (
    <View style={[styles.container, { height, backgroundColor }]}>
      <View style={styles.circleTopRight} pointerEvents="none" />
      <View style={styles.circleBottomLeft} pointerEvents="none" />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text style={styles.badgeLabel}>ANNOUNCEMENT</Text>
          {item?.category ? (
            <View style={styles.categoryPill}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          ) : null}
        </View>

        {item?.title ? (
          <Text style={styles.title} numberOfLines={3}>
            {item.title}
          </Text>
        ) : null}

        {item?.description ? (
          <Text style={styles.description} numberOfLines={5}>
            {item.description}
          </Text>
        ) : null}

        {item?.requirements ? (
          <View style={styles.lookingForBox}>
            <Text style={styles.lookingForLabel}>Looking for</Text>
            <Text style={styles.lookingForText} numberOfLines={2}>
              {item.requirements}
            </Text>
          </View>
        ) : null}

        <View style={styles.footer}>
          <Text style={styles.investor}>@{item?.username || 'investor'}</Text>
          {postedDate ? <Text style={styles.date}>{postedDate}</Text> : null}
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    justifyContent: 'center',
    overflow: 'hidden',
    paddingHorizontal: spacing.xl,
  },
  circleTopRight: {
    position: 'absolute',
    top: -80,
    right: -70,
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  circleBottomLeft: {
    position: 'absolute',
    bottom: -100,
    left: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  content: {
    gap: spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    flexWrap: 'wrap',
  },
  badgeLabel: {
    color: 'rgba(255, 255, 255, 0.72)',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.4,
  },
  categoryPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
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
    fontSize: 28,
    fontWeight: '800',
    lineHeight: 34,
  },
  description: {
    color: 'rgba(255, 255, 255, 0.86)',
    fontSize: 16,
    lineHeight: 24,
  },
  lookingForBox: {
    borderLeftWidth: 3,
    borderLeftColor: 'rgba(255, 255, 255, 0.45)',
    paddingLeft: spacing.md,
    gap: 2,
  },
  lookingForLabel: {
    color: 'rgba(255, 255, 255, 0.68)',
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  lookingForText: {
    color: '#FFFFFF',
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.22)',
  },
  investor: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  date: {
    color: 'rgba(255, 255, 255, 0.68)',
    fontSize: 13,
  },
})
