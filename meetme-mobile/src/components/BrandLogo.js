import React from 'react'
import { Image, StyleSheet, View } from 'react-native'
import { radius, spacing } from '../theme'

const FULL_LOGO = require('../../assets/logo.png')
const ICON_MARK = require('../../assets/icon.png')

export default function BrandLogo({
  variant = 'full',
  width = 164,
  height = 56,
  size = 28,
  style,
}) {
  if (variant === 'mark') {
    return (
      <Image
        source={ICON_MARK}
        style={[
          {
            width: size,
            height: size,
            borderRadius: Math.round(size * 0.25),
          },
          style,
        ]}
        resizeMode="cover"
        accessibilityLabel="meetMe logo"
      />
    )
  }

  return (
    <View style={[styles.fullContainer, style]}>
      <Image
        source={FULL_LOGO}
        style={{ width, height }}
        resizeMode="contain"
        accessibilityLabel="meetMe"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  fullContainer: {
    alignSelf: 'flex-start',
    backgroundColor: '#000000',
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
})
