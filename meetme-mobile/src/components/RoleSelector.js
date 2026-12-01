import React from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { USER_ROLES } from '../constants/api'
import { colors, radius, spacing, typography } from '../theme'

export default function RoleSelector({ value, onChange, error, disabled = false }) {
  return (
    <View style={styles.container}>
      <Text style={styles.label}>Account Role</Text>

      <View style={styles.list}>
        {USER_ROLES.map((role) => {
          const selected = value === role.value
          return (
            <Pressable
              key={role.value}
              disabled={disabled}
              onPress={() => onChange(role.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[
                styles.card,
                selected && styles.cardSelected,
                disabled && styles.cardDisabled,
              ]}
            >
              <View style={styles.cardHeader}>
                <Text style={[styles.roleLabel, selected && styles.roleLabelSelected]}>
                  {role.label}
                </Text>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected ? <View style={styles.radioInner} /> : null}
                </View>
              </View>
              <Text style={styles.roleDescription}>{role.description}</Text>
            </Pressable>
          )
        })}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.lg,
  },
  label: {
    ...typography.label,
    marginBottom: spacing.sm,
  },
  list: {
    gap: spacing.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  cardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
  },
  cardDisabled: {
    opacity: 0.6,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  roleLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
  },
  roleLabelSelected: {
    color: colors.primary,
  },
  roleDescription: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  radioSelected: {
    borderColor: colors.primary,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  errorText: {
    marginTop: spacing.xs,
    fontSize: 12,
    fontWeight: '500',
    color: colors.danger,
  },
})
