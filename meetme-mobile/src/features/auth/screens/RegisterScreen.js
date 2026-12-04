import React, { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import AppButton from '../../../components/AppButton'
import AppInput from '../../../components/AppInput'
import ErrorBanner from '../../../components/ErrorBanner'
import RoleSelector from '../../../components/RoleSelector'
import ScreenContainer from '../../../components/ScreenContainer'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'
import { validateRegisterForm } from '../../../utils/validation'

export default function RegisterScreen({ navigation }) {
  const { register, isSubmitting, authError, clearError } = useAuth()

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('developer')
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
    const errors = validateRegisterForm({
      fullName,
      username,
      email,
      password,
      confirmPassword,
      role,
    })

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    await register({
      fullName,
      username,
      email,
      password,
      role,
    })
  }

  const handleGoToLogin = () => {
    clearError()
    navigation.replace('Login')
  }

  const handleBackToFeed = () => {
    clearError()
    navigation.goBack()
  }

  return (
    <ScreenContainer>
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
        <Text style={styles.title}>Create account</Text>
        <Text style={styles.subtitle}>
          Join developers and investors shipping new products.
        </Text>
      </View>

      <View style={styles.card}>
        <ErrorBanner message={authError} onDismiss={clearError} />

        <AppInput
          label="Full Name"
          value={fullName}
          onChangeText={handleFieldChange('fullName', setFullName)}
          placeholder="Jane Doe"
          autoCapitalize="words"
          returnKeyType="next"
          error={fieldErrors.fullName}
          editable={!isSubmitting}
        />

        <AppInput
          label="Username"
          value={username}
          onChangeText={handleFieldChange('username', setUsername)}
          placeholder="janedoe"
          autoCapitalize="none"
          returnKeyType="next"
          error={fieldErrors.username}
          editable={!isSubmitting}
        />

        <AppInput
          label="Email"
          value={email}
          onChangeText={handleFieldChange('email', setEmail)}
          placeholder="jane@example.com"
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
          placeholder="At least 8 characters"
          secureTextEntry
          returnKeyType="next"
          error={fieldErrors.password}
          editable={!isSubmitting}
        />

        <AppInput
          label="Confirm Password"
          value={confirmPassword}
          onChangeText={handleFieldChange('confirmPassword', setConfirmPassword)}
          placeholder="Re-enter your password"
          secureTextEntry
          returnKeyType="done"
          error={fieldErrors.confirmPassword}
          editable={!isSubmitting}
        />

        <RoleSelector
          value={role}
          onChange={handleFieldChange('role', setRole)}
          error={fieldErrors.role}
          disabled={isSubmitting}
        />

        <AppButton
          title="Create Account"
          onPress={handleSubmit}
          loading={isSubmitting}
        />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <Pressable
          onPress={handleGoToLogin}
          disabled={isSubmitting}
          hitSlop={8}
        >
          <Text style={styles.footerLink}>Sign in</Text>
        </Pressable>
      </View>
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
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
