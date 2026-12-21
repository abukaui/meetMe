import React from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import AnnouncementsScreen from '../features/announcements/screens/AnnouncementsScreen'
import CreateAnnouncementScreen from '../features/announcements/screens/CreateAnnouncementScreen'
import LoginScreen from '../features/auth/screens/LoginScreen'
import RegisterScreen from '../features/auth/screens/RegisterScreen'
import HomeScreen from '../features/home/screens/HomeScreen'
import ChatScreen from '../features/messages/screens/ChatScreen'
import ConversationsScreen from '../features/messages/screens/ConversationsScreen'
import {
  NotificationsProvider,
  useNotifications,
} from '../features/notifications/context/NotificationsContext'
import NotificationsScreen from '../features/notifications/screens/NotificationsScreen'
import DeveloperCardScreen from '../features/profile/screens/DeveloperCardScreen'
import EditContactScreen from '../features/profile/screens/EditContactScreen'
import ProfileScreen from '../features/profile/screens/ProfileScreen'
import CreateProjectScreen from '../features/projects/screens/CreateProjectScreen'
import useAuth from '../hooks/useAuth'
import { colors } from '../theme'

const Stack = createNativeStackNavigator()
const Tab = createBottomTabNavigator()

const TAB_GLYPHS = {
  Feed: '▶',
  Create: '+',
}

function MainTabsContent() {
  const { user, isAuthenticated } = useAuth()
  const { unreadCount } = useNotifications()
  const isDeveloper = isAuthenticated && user?.role === 'developer'
  const isInvestor = isAuthenticated && user?.role === 'investor'
  const canCreate = isDeveloper || isInvestor

  return (
    <Tab.Navigator
      initialRouteName="Feed"
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: colors.surface },
        headerTitleStyle: { fontWeight: '700', color: colors.text },
        headerShadowVisible: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
        tabBarIcon: ({ color, focused }) => {
          if (route.name === 'Announcements') {
            return (
              <Ionicons
                name={focused ? 'megaphone' : 'megaphone-outline'}
                size={21}
                color={color}
              />
            )
          }
          if (route.name === 'Notifications') {
            return (
              <Ionicons
                name={focused ? 'notifications' : 'notifications-outline'}
                size={22}
                color={color}
              />
            )
          }
          if (route.name === 'Messages') {
            return (
              <Ionicons
                name={focused ? 'chatbubbles' : 'chatbubbles-outline'}
                size={22}
                color={color}
              />
            )
          }
          if (route.name === 'Profile') {
            return (
              <Ionicons
                name={focused ? 'person' : 'person-outline'}
                size={22}
                color={color}
              />
            )
          }
          return (
            <Text style={[styles.tabIcon, { color }]}>
              {TAB_GLYPHS[route.name] || '•'}
            </Text>
          )
        },
      })}
    >
      <Tab.Screen
        name="Feed"
        component={HomeScreen}
        options={{
          title: 'meetMe',
          tabBarLabel: 'Feed',
          headerShown: false,
        }}
      />

      <Tab.Screen
        name="Announcements"
        component={AnnouncementsScreen}
        options={{ title: 'Announcements', tabBarLabel: 'Announcements' }}
      />

      {canCreate ? (
        <Tab.Screen
          name="Create"
          component={isDeveloper ? CreateProjectScreen : CreateAnnouncementScreen}
          options={{
            title: isDeveloper ? 'Create Project' : 'New Announcement',
            tabBarLabel: 'Create',
          }}
        />
      ) : null}

      {isAuthenticated ? (
        <Tab.Screen
          name="Notifications"
          component={NotificationsScreen}
          options={{
            title: 'Notifications',
            tabBarLabel: 'Notifications',
            tabBarBadge:
              unreadCount > 0 ? (unreadCount > 99 ? '99+' : unreadCount) : undefined,
          }}
        />
      ) : null}

      {isAuthenticated ? (
        <Tab.Screen
          name="Messages"
          component={ConversationsScreen}
          options={{ title: 'Messages', tabBarLabel: 'Messages' }}
        />
      ) : null}

      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ title: 'Profile', tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  )
}

function MainTabs() {
  return (
    <NotificationsProvider>
      <MainTabsContent />
    </NotificationsProvider>
  )
}

export default function AppNavigator() {
  const { isAuthenticated } = useAuth()

  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabs} />

      <Stack.Screen
        name="DeveloperCard"
        component={DeveloperCardScreen}
        options={{
          headerShown: true,
          title: 'Developer Profile',
          headerStyle: { backgroundColor: colors.surface },
          headerTitleStyle: { fontWeight: '700', color: colors.text },
          headerShadowVisible: false,
        }}
      />

      {isAuthenticated ? (
        <Stack.Screen
          name="EditContact"
          component={EditContactScreen}
          options={{
            headerShown: true,
            title: 'Edit Contact Info',
            headerStyle: { backgroundColor: colors.surface },
            headerTitleStyle: { fontWeight: '700', color: colors.text },
            headerShadowVisible: false,
          }}
        />
      ) : null}

      {isAuthenticated ? (
        <Stack.Screen
          name="Chat"
          component={ChatScreen}
          options={({ route }) => ({
            headerShown: true,
            title: route?.params?.otherUsername
              ? `@${route.params.otherUsername}`
              : 'Chat',
            headerStyle: { backgroundColor: colors.surface },
            headerTitleStyle: { fontWeight: '700', color: colors.text },
            headerShadowVisible: false,
          })}
        />
      ) : null}

      {!isAuthenticated ? (
        <Stack.Group
          screenOptions={{
            headerShown: false,
            presentation: 'modal',
            animation: 'slide_from_bottom',
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen name="Register" component={RegisterScreen} />
        </Stack.Group>
      ) : null}
    </Stack.Navigator>
  )
}

const styles = StyleSheet.create({
  tabIcon: {
    fontSize: 16,
    fontWeight: '700',
  },
})
