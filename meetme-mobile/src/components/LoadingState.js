import React from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { colors, spacing, typography } from '../theme'
import BrandLogo from './BrandLogo'

export default function LoadingState({ message = 'Loading...', showLogo = false }) {
  if (showLogo) {
    return (
      <View style={[styles.container, styles.splashContainer]}>
        <BrandLogo
          width={250}
          height={86}
          style={styles.splashLogo}
        />
        <ActivityIndicator size="small" color="#FFFFFF" style={styles.splashSpinner} />
        {message ? <Text style={styles.splashMessage}>{message}</Text> : null}
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    backgroundColor: colors.background,
  },
  splashContainer: {
    backgroundColor: '#000000',
  },
  splashLogo: {
    alignSelf: 'center',
    paddingHorizontal: 0,
    paddingVertical: 0,
  },
  splashSpinner: {
    marginTop: spacing.xl,
  },
  splashMessage: {
    ...typography.caption,
    color: '#94A3B8',
    marginTop: spacing.sm,
  },
  message: {
    ...typography.caption,
    marginTop: spacing.md,
  },
})
