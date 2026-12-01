import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import LoadingState from '../components/LoadingState'
import useAuth from '../hooks/useAuth'
import AppNavigator from './AppNavigator'
import AuthNavigator from './AuthNavigator'

export default function RootNavigator() {
  const { isAuthenticated, isRestoring } = useAuth()

  if (isRestoring) {
    return <LoadingState message="Restoring your session..." />
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? <AppNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  )
}
