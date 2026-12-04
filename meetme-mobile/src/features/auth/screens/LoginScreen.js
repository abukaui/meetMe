import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import AppButton from '../../../components/AppButton'
import AppInput from '../../../components/AppInput'
import ErrorBanner from '../../../components/ErrorBanner'
import ScreenContainer from '../../../components/ScreenContainer'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { validateLoginForm } from '../../../utils/validation'

export default function LoginScreen({ navigation }) {
  const { login, isSubmitting, authError, clearError } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})

  const handleFieldChange = (field, setter) => (value) => {
    setter(value)
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    }
    if (authError) {
      clearError()
    }
  }

  const handleSubmit = async () => {
    const errors = validateLoginForm({ email, password })
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    await login({ email, password })
  }

  const handleGoToRegister = () => {
    clearError()
    navigation.replace('Register')
  }

  const handleBackToFeed = () => {
    clearError()
    navigation.goBack()
  }

  return (
    <ScreenContainer contentContainerStyle={styles.scrollContent}>
      {navigation.canGoBack() ? (
        <Pressable
          onPress={handleBackToFeed}
          disabled={isSubmitting}
          hitSlop={8}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back to feed</Text>
        </Pressable>
      ) : null}

      <View style={styles.header}>
        <View style={styles.brandBadge}>
          <Text style={styles.brandBadgeText}>meetMe</Text>
        </View>
        <Text style={styles.title}>Welcome back</Text>
        <Text style={styles.subtitle}>
          Sign in to connect with builders and investors.
        </Text>
      </View>

      <View style={styles.card}>
        <ErrorBanner message={authError} onDismiss={clearError} />

        <AppInput
          label="Email"
          value={email}
          onChangeText={handleFieldChange('email', setEmail)}
          placeholder="you@example.com"
          keyboardType="email-address"
          autoCapitalize="none"
          returnKeyType="next"
          error={fieldErrors.email}
          editable={!isSubmitting}
        />

        <AppInput
          label="Password"
          value={password}
          onChangeText={handleFieldChange('password', setPassword)}
          placeholder="Enter your password"
          secureTextEntry
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
          error={fieldErrors.password}
          editable={!isSubmitting}
        />

        <AppButton
          title="Sign In"
          onPress={handleSubmit}
          loading={isSubmitting}
          style={styles.submitButton}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>New to meetMe? </Text>
        <Pressable
          onPress={handleGoToRegister}
          disabled={isSubmitting}
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Create an account</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  scrollContent: {
    justifyContent: 'center',
  },
  backButton: {
    alignSelf: 'flex-start',
    marginBottom: spacing.lg,
  },
  backButtonText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.primary,
  },
  header: {
    marginBottom: spacing.xl,
  },
  brandBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    marginBottom: spacing.md,
  },
  brandBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.3,
  },
  title: {
    ...typography.title,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  submitButton: {
    marginTop: spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
  },
  footerText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  footerLink: {
    ...typography.body,
    fontWeight: '600',
    color: colors.primary,
  },
})
