import React from 'react'
import { Alert, Platform, StyleSheet, Text, View } from 'react-native'
import AppButton from '../../../components/AppButton'
import ScreenContainer from '../../../components/ScreenContainer'
import useAuth from '../../../hooks/useAuth'
import { colors, radius, shadows, spacing, typography } from '../../../theme'

export default function ProfileScreen({ navigation }) {
  const { user, isAuthenticated, logout } = useAuth()

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      logout()
      return
    }

    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ])
  }

  return (
    <ScreenContainer>
      {isAuthenticated ? (
        <View style={styles.card}>
          <View style={styles.headerRow}>
            <View style={styles.identity}>
              <Text style={styles.name}>
                {user?.full_name || user?.username || 'Builder'}
              </Text>
              <Text style={styles.handle}>@{user?.username}</Text>
            </View>
            <View style={styles.rolePill}>
              <Text style={styles.rolePillText}>
                {(user?.role || 'general').toUpperCase()}
              </Text>
            </View>
          </View>

          <Text style={styles.email}>{user?.email}</Text>

          {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

          <AppButton
            title="Sign Out"
            onPress={handleLogout}
            variant="outline"
            style={styles.logoutButton}
          />
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.name}>Join meetMe</Text>
          <Text style={styles.guestSubtitle}>
            Sign in or create an account to publish demos, follow builders, and save projects.
          </Text>
          <View style={styles.guestActions}>
            <AppButton
              title="Sign In"
              onPress={() => navigation.navigate('Login')}
              style={styles.guestButton}
            />
            <AppButton
              title="Create Account"
              onPress={() => navigation.navigate('Register')}
              variant="outline"
              style={styles.guestButton}
            />
          </View>
        </View>
      )}
    </ScreenContainer>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  identity: {
    flex: 1,
  },
  name: {
    ...typography.heading,
    marginBottom: 2,
  },
  handle: {
    ...typography.caption,
    color: colors.primary,
  },
  rolePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.4,
  },
  email: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  bio: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
  },
  logoutButton: {
    minHeight: 46,
  },
  guestSubtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  guestActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  guestButton: {
    flex: 1,
    minHeight: 46,
  },
})
