import React from 'react'
import { NavigationContainer } from '@react-navigation/native'
import LoadingState from '../components/LoadingState'
import useAuth from '../hooks/useAuth'
import AppNavigator from './AppNavigator'

export default function RootNavigator() {
  const { isRestoring } = useAuth()

  if (isRestoring) {
    return <LoadingState showLogo message="Loading meetMe..." />
  }

  return (
    <NavigationContainer>
      <AppNavigator />
    </NavigationContainer>
  )
}
